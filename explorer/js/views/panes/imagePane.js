// "Image & Caption" tab: the visualization, its caption, dataset details and agreement statistics.

import { DATASETS } from '../../config.js';
import { state } from '../../state.js';
import { refreshImageUrl } from '../../data/items.js';
import { escapeHtml, percent } from '../../utils/dom.js';

function formatField(field, value) {
  if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) return null;
  switch (field.type) {
    case 'date':
      return escapeHtml(new Date(value).toISOString().slice(0, 10));
    case 'link':
      return `<a href="${escapeHtml(value)}" target="_blank" rel="noopener">${escapeHtml(value)}</a>`;
    case 'list':
      return value.map(v => `<span class="chip">${escapeHtml(v)}</span>`).join(' ');
    default:
      return escapeHtml(value);
  }
}

export async function renderImagePane(container, isCurrent) {
  const itemId = state.activeItemId;
  const ds = DATASETS[state.dataset];
  const item = state.items.get(itemId);
  const s = state.itemSummary.get(itemId);

  const details = ds.detailFields
    .map(f => [f, formatField(f, item?.fields[f.column])])
    .filter(([, html]) => html !== null)
    .map(([f, html]) => `<div class="detail-label">${escapeHtml(f.label)}</div><div class="detail-value">${html}</div>`)
    .join('');

  const label = item ? (item.isMisleading ? 'misleading' : 'not misleading') : 'unknown';

  container.innerHTML = `
    <div id="pane-image">
      <div class="image-col">
        <div class="detail-label">Visualization</div>
        <div id="item-image-box" class="image-placeholder">Loading image…</div>
      </div>
      <div id="caption-box">
        <div class="detail-label">Caption</div>
        <div id="caption-text">${escapeHtml(item?.caption || '(no caption available)')}</div>
        <div class="detail-label">Item ID</div>
        <div class="detail-value item-id-value">${escapeHtml(itemId)}</div>
        <div class="detail-label">Ground truth</div>
        <div class="detail-value">${label}</div>
        ${details}
        <div class="detail-label">Agreement stats</div>
        <div class="detail-value agreement-stats">${Number.isFinite(s?.mean_sim) ? `
          mean: <span class="stat-mean">${percent(s.mean_sim)}</span>
          min: <span class="stat-min">${percent(s.min_sim)}</span>
          max: <span class="stat-max">${percent(s.max_sim)}</span>` : 'n/a'}
        </div>
      </div>
    </div>`;

  const box = container.querySelector('#item-image-box');
  if (!item?.imageUrl) {
    box.textContent = 'no image';
    return;
  }
  const img = document.createElement('img');
  img.id = 'item-img';
  img.alt = `${ds.itemNoun} ${itemId}`;
  let retried = false;
  img.onload = () => { box.className = ''; };
  img.onerror = async () => {
    // The viewer's links expire: ask for a fresh one once.
    const url = retried ? null : await refreshImageUrl(state.dataset, item);
    retried = true;
    if (url && isCurrent()) img.src = url;
    else { box.className = 'image-placeholder'; box.textContent = 'no image'; }
  };
  img.src = item.imageUrl;
  box.replaceChildren(img);
}

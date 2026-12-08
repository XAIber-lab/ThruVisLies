// Middle panel: item list (sorted by inter-model agreement) and selection by id.

import { state, selectItems } from '../state.js';
import { emit } from '../events.js';
import { $, escapeHtml, truncate } from '../utils/dom.js';

const MAX_ROWS = 300;

export function renderItemList(ids) {
  const list = $('item-list');
  ids = Array.isArray(ids) ? ids : Array.from(ids);
  $('item-count').textContent = `${ids.length}`;
  if (ids.length === 0) {
    list.innerHTML = '<div class="empty-state">No items match</div>';
    return;
  }

  // Lowest agreement first: the items on which the models disagree most.
  const sorted = [...ids].sort((a, b) =>
    (state.itemSummary.get(a)?.mean_sim ?? 1) - (state.itemSummary.get(b)?.mean_sim ?? 1));

  list.innerHTML = '';
  for (const id of sorted.slice(0, MAX_ROWS)) list.append(itemRow(id));
  if (sorted.length > MAX_ROWS) {
    const more = document.createElement('div');
    more.className = 'empty-state';
    more.textContent = `+ ${sorted.length - MAX_ROWS} more`;
    list.append(more);
  }
}

function itemRow(id) {
  const s = state.itemSummary.get(id);
  const item = state.items.get(id);
  const row = document.createElement('div');
  row.className = `item-row${id === state.activeItemId ? ' active' : ''}`;
  row.dataset.id = id;

  const tag = s?.is_misleading === true ? ['misleading', 'misleading']
    : s?.is_misleading === false ? ['not-misleading', 'not misleading'] : ['', '?'];
  const mean = Number.isFinite(s?.mean_sim) ? `${(s.mean_sim * 100).toFixed(0)}% agreement` : '';

  row.innerHTML = `
    <div class="item-row-head">
      <span class="item-id">${escapeHtml(id)}</span>
      <span class="item-tag ${tag[0]}">${tag[1]}</span>
    </div>
    ${item?.preview ? `<span class="item-preview">${escapeHtml(truncate(item.preview, 80))}</span>` : ''}
    <span class="item-mean">${mean}</span>`;
  row.addEventListener('click', () => emit('item:select', id));
  return row;
}

export function highlightActiveItem() {
  document.querySelectorAll('.item-row').forEach(r => {
    r.classList.toggle('active', r.dataset.id === state.activeItemId);
  });
}

// ── Selection by id ──────────────────────────────────────
export function initIdSearch() {
  const input = $('id-search-input');
  $('id-search-btn').addEventListener('click', () => selectByIds(input.value));
  input.addEventListener('keydown', e => { if (e.key === 'Enter') selectByIds(input.value); });
}

function showMessage(text, cls) {
  const msg = $('id-search-msg');
  msg.textContent = text;
  msg.className = cls;
}

function selectByIds(rawInput) {
  const requested = rawInput.split(/[,\n]+/).map(s => s.trim()).filter(Boolean);
  if (requested.length === 0) {
    showMessage('Enter at least one id.', 'msg-error');
    return;
  }

  const found = requested.filter(id => state.itemSummary.has(id));
  const notFound = requested.filter(id => !state.itemSummary.has(id));
  if (found.length === 0) {
    showMessage(`No matching ids found (${requested.length} tried).`, 'msg-error');
    return;
  }

  selectItems(found);
  emit('selection:change', found);
  if (found.length === 1) emit('item:select', found[0]);

  if (notFound.length === 0) {
    showMessage(`${found.length} item${found.length > 1 ? 's' : ''} selected.`, 'msg-ok');
  } else {
    const shown = notFound.slice(0, 3).join(', ') + (notFound.length > 3 ? '…' : '');
    showMessage(`${found.length} selected · ${notFound.length} not found: ${shown}`, 'msg-warn');
  }
}

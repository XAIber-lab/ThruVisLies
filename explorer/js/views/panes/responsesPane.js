// "Model Responses" tab: one card per model with verdict, analysis, explanation and scores.

import { categoryLabel } from '../../config.js';
import { state, modelLabel } from '../../state.js';
import { loadResponses } from '../../data/results.js';
import { escapeHtml, truncate } from '../../utils/dom.js';

export async function renderResponsesPane(container, isCurrent) {
  container.innerHTML = '<div class="empty-state">Loading responses…</div>';
  const responses = await loadResponses(state.dataset, state.experiment, state.activeItemId);
  if (!isCurrent()) return;

  const models = state.models.filter(m => m in responses)
    .concat(Object.keys(responses).filter(m => !state.models.includes(m)).sort());
  if (models.length === 0) {
    container.innerHTML = '<div class="empty-state">No responses for this item in this experiment</div>';
    return;
  }

  container.innerHTML = `<div id="responses-list">${models.map(m => responseCard(responses[m])).join('')}</div>`;
}

function responseCard(r) {
  const scored = Object.entries(r.categories).filter(([, c]) => c.score > 0);
  const scoresHtml = scored.length === 0 ? '' : `
    <div class="field-label">Scores</div>
    <div class="scores-row">${scored.map(([key, c]) =>
      `<span class="score-chip" title="${escapeHtml(c.why)}">${escapeHtml(categoryLabel(key))}: ${c.score}</span>`).join('')}
    </div>`;

  return `
    <div class="response-card">
      <div class="model-name">${escapeHtml(modelLabel(r.model))}</div>
      <span class="verdict ${r.is_misleading}">${r.is_misleading ? '⚠ misleading' : '✓ not misleading'}</span>
      ${r.analysis ? `<div class="field-label">Analysis</div><div class="field-text">${escapeHtml(truncate(r.analysis, 400))}</div>` : ''}
      ${r.why_misleading ? `<div class="field-label">Why misleading</div><div class="field-text">${escapeHtml(truncate(r.why_misleading, 300))}</div>` : ''}
      ${scoresHtml}
    </div>`;
}

// Keeps the main controls and the open item in the page address, so a view can be shared as a link.

import { DATASETS, EXPERIMENTS, PLOT_MODES, isKeyAvailable } from './config.js';
import { state } from './state.js';

const PARAMS = {
  dataset: { param: 'dataset', valid: v => v in DATASETS },
  experiment: { param: 'exp', valid: v => EXPERIMENTS.some(e => e.id === v) },
  key: { param: 'key', valid: v => typeof v === 'string' && v.length > 0 },
  colorBy: { param: 'color', valid: v => ['misleading', 'mean_sim', 'model'].includes(v) },
  filter: { param: 'filter', valid: v => ['all', 'misleading', 'not_misleading'].includes(v) },
  plotMode: { param: 'mode', valid: v => PLOT_MODES.some(m => m.id === v) },
};

export function readUrlState() {
  const params = new URLSearchParams(window.location.search);
  for (const [field, { param, valid }] of Object.entries(PARAMS)) {
    const value = params.get(param);
    if (value !== null && valid(value)) state[field] = value;
  }
  if (!isKeyAvailable(state.key, state.experiment)) state.key = 'a___whymis';
  const item = params.get('item');
  if (item) state.activeItemId = item;
}

export function writeUrlState() {
  const params = new URLSearchParams();
  for (const [field, { param }] of Object.entries(PARAMS)) params.set(param, state[field]);
  if (state.activeItemId) params.set('item', state.activeItemId);
  const url = `${window.location.pathname}?${params}${window.location.hash}`;
  try {
    window.history.replaceState(null, '', url);
  } catch {
    // Some embedding contexts (sandboxed iframes) forbid history changes.
  }
}

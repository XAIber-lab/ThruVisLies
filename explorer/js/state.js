// Shared application state and the selection helpers that depend on the plot mode.

import { DEFAULT_DATASET, DEFAULT_KEY } from './config.js';

export const state = {
  // Controls
  dataset: DEFAULT_DATASET,
  experiment: 'E1A',
  key: DEFAULT_KEY,
  colorBy: 'misleading',
  filter: 'all',
  plotMode: 'A', // A: by item (all dots) · B: by response · C: per item (averaged)

  // Data
  items: new Map(),       // item_id → { id, rowIndex, isMisleading, caption, preview, fields }
  models: [],             // model nicknames present in the current data, in models.csv order
  modelInfo: new Map(),   // nickname → row of models.csv
  umapData: [],           // [{ item_id, model, x, y }]
  plotData: [],           // umapData reshaped for the current plot mode
  agreement: [],          // [{ item_id, model_a, model_b, cosine_sim }]
  itemSummary: new Map(), // item_id → { mean_sim, min_sim, max_sim, is_misleading }

  // Selection: item ids in modes A and C, "item_id::model" keys in mode B
  selectedIds: new Set(),
  selectedKeys: new Set(),
  activeItemId: null,
  activeTab: 'image',
};

export function modelLabel(model) {
  return state.modelInfo.get(model)?.name ?? model;
}

// ── Selection helpers ────────────────────────────────────
export function dotKey(d) {
  return state.plotMode === 'B' ? `${d.item_id}::${d.model}` : d.item_id;
}

export function isSelected(d) {
  return state.plotMode === 'B'
    ? state.selectedKeys.has(dotKey(d))
    : state.selectedIds.has(d.item_id);
}

export function hasSelection() {
  return state.plotMode === 'B' ? state.selectedKeys.size > 0 : state.selectedIds.size > 0;
}

export function clearSelection() {
  state.selectedIds.clear();
  state.selectedKeys.clear();
}

export function addToSelection(d) {
  if (state.plotMode === 'B') state.selectedKeys.add(dotKey(d));
  else state.selectedIds.add(d.item_id);
}

// Selects every dot of the given items, whatever the plot mode.
export function selectItems(ids) {
  clearSelection();
  for (const id of ids) {
    if (state.plotMode === 'B') {
      state.plotData
        .filter(d => d.item_id === id)
        .forEach(d => state.selectedKeys.add(`${d.item_id}::${d.model}`));
    } else {
      state.selectedIds.add(id);
    }
  }
}

// Unique item ids of the current selection.
export function selectedItemIds() {
  if (state.plotMode === 'B') {
    return new Set(Array.from(state.selectedKeys, k => k.split('::')[0]));
  }
  return state.selectedIds;
}

// Item ids to list: the selection if any, otherwise every item in the projection.
export function listedItemIds() {
  const sel = selectedItemIds();
  return Array.from(sel.size > 0 ? sel : state.itemSummary.keys());
}

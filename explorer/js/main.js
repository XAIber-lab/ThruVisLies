// Entry point: boots DuckDB, loads data for the current controls and connects views through events.

import { DATASETS, getExperiment } from './config.js';
import { state, clearSelection, selectedItemIds, listedItemIds } from './state.js';
import { on } from './events.js';
import { initDuckDB } from './db.js';
import { loadItems } from './data/items.js';
import { loadModels, loadProjection, loadAgreement, prefetchResponses } from './data/results.js';
import { readUrlState, writeUrlState } from './url.js';
import { $, setStatus } from './utils/dom.js';
import { initTheme } from './utils/theme.js';
import { initControls } from './views/controls.js';
import { renderPlot, updateSelectionStyles, updateBadge, buildPlotData } from './views/scatter.js';
import { renderItemList, highlightActiveItem, initIdSearch } from './views/itemList.js';
import { initTabs, switchTab, renderDetailPane } from './views/detail.js';
import { runClusterAnalysis } from './views/panes/analysisPane.js';

// Guards against out-of-order results when the controls change quickly.
let loadToken = 0;

async function loadData({ keepItem = false } = {}) {
  const token = ++loadToken;
  const { dataset, key, experiment } = state;
  const ds = DATASETS[dataset];
  setStatus(`Loading ${ds.short} · ${experiment} · ${key}…`, 'loading');

  try {
    const [items, umapData, agreement] = await Promise.all([
      loadItems(dataset),
      loadProjection(dataset, key, experiment),
      loadAgreement(dataset, key, experiment),
    ]);
    if (token !== loadToken) return;

    state.items = items;
    state.umapData = umapData;
    state.agreement = agreement;

    const present = new Set();
    agreement.forEach(r => { present.add(r.model_a); present.add(r.model_b); });
    umapData.forEach(r => { if (r.model) present.add(r.model); });
    const ordered = [...state.modelInfo.keys()].filter(m => present.has(m));
    state.models = ordered.concat([...present].filter(m => !state.modelInfo.has(m)).sort());

    buildItemSummary();
    clearSelection();
    if (!keepItem || !state.itemSummary.has(state.activeItemId)) state.activeItemId = null;

    buildPlotData();
    renderPlot();
    updateBadge();
    renderItemList(listedItemIds());
    renderDetailPane();
    writeUrlState();
    setStatus(`${ds.short} · ${state.plotData.length} pts · ${state.itemSummary.size} ${ds.itemNounPlural} · ${state.models.length} models`, 'ready');

    // Start downloading this experiment's responses so the detail tabs open quickly.
    prefetchResponses(dataset, experiment).catch(e => console.warn('Prefetch failed:', e.message));
  } catch (e) {
    if (token !== loadToken) return;
    setStatus(`Error: ${e.message}`, 'error');
    console.error(e);
  }
}

// Per-item agreement statistics, with the dataset's ground-truth label.
function buildItemSummary() {
  const sims = new Map();
  for (const r of state.agreement) {
    if (!sims.has(r.item_id)) sims.set(r.item_id, []);
    sims.get(r.item_id).push(r.cosine_sim);
  }
  // Items in the projection without agreement rows still get an entry.
  for (const d of state.umapData) if (!sims.has(d.item_id)) sims.set(d.item_id, []);

  state.itemSummary.clear();
  for (const [id, values] of sims) {
    const item = state.items.get(id);
    state.itemSummary.set(id, {
      mean_sim: values.length ? d3.mean(values) : NaN,
      min_sim: values.length ? d3.min(values) : NaN,
      max_sim: values.length ? d3.max(values) : NaN,
      is_misleading: item ? item.isMisleading : null,
    });
  }
}

function onSelectionChange(ids) {
  updateBadge();
  updateSelectionStyles();
  renderItemList(ids ?? listedItemIds());
}

function onItemSelect(itemId) {
  state.activeItemId = itemId;
  highlightActiveItem();
  renderDetailPane();
  writeUrlState();
}

function wireEvents() {
  on('controls:data', () => loadData());
  on('controls:view', () => { renderPlot(); writeUrlState(); });
  on('controls:mode', () => {
    clearSelection();
    renderPlot();
    onSelectionChange();
    writeUrlState();
  });
  on('selection:change', onSelectionChange);
  on('item:select', onItemSelect);
  on('theme:change', () => {
    if (state.plotData.length) renderPlot();
    if (state.activeTab === 'heatmap') renderDetailPane();
  });

  $('btn-reset').addEventListener('click', () => loadData({ keepItem: true }));
  $('btn-clear').addEventListener('click', () => {
    clearSelection();
    onSelectionChange();
  });
  $('analyse-btn').addEventListener('click', async () => {
    const ids = Array.from(selectedItemIds());
    if (ids.length === 0) return;
    await switchTab('analysis');
    runClusterAnalysis(ids);
  });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (state.umapData.length) renderPlot(); }, 100);
  });
}

async function boot() {
  readUrlState();
  initTheme();
  initControls();
  initTabs();
  initIdSearch();
  wireEvents();

  try {
    setStatus('Initializing DuckDB…', 'loading');
    await initDuckDB();
    setStatus('Loading models…', 'loading');
    const models = await loadModels();
    state.modelInfo = new Map(models.map(m => [m.model, m]));
    await loadData({ keepItem: true });
    if (state.activeItemId) highlightActiveItem();
  } catch (e) {
    setStatus(`Boot error: ${e.message}`, 'error');
    console.error(e);
  }
}

// Exposed for debugging from the browser console.
window.thruvislies = { state, getExperiment };

boot();

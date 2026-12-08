// Top bar: builds the selects from the configuration and turns changes into events.

import { DATASETS, EXPERIMENTS, KEY_GROUPS, PLOT_MODES, DEFAULT_KEY, isKeyAvailable } from '../config.js';
import { state } from '../state.js';
import { emit } from '../events.js';
import { $ } from '../utils/dom.js';

function option(value, label, title = '') {
  const el = document.createElement('option');
  el.value = value;
  el.textContent = label;
  if (title) el.title = title;
  return el;
}

export function initControls() {
  const selDataset = $('sel-dataset');
  Object.entries(DATASETS).forEach(([key, ds]) => selDataset.append(option(key, ds.label)));

  const selExperiment = $('sel-experiment');
  EXPERIMENTS.forEach(e => selExperiment.append(option(e.id, e.label)));

  const selKey = $('sel-key');
  KEY_GROUPS.forEach(group => {
    const og = document.createElement('optgroup');
    og.label = group.label;
    group.keys.forEach(([value, label]) => og.append(option(value, label)));
    selKey.append(og);
  });

  const selMode = $('sel-plotmode');
  PLOT_MODES.forEach(m => selMode.append(option(m.id, m.label, m.desc)));

  syncControls();

  selDataset.addEventListener('change', e => {
    state.dataset = e.target.value;
    if (!DATASETS[state.dataset].labelColumn) state.filter = 'all';
    syncControls();
    emit('controls:data');
  });
  selExperiment.addEventListener('change', e => {
    state.experiment = e.target.value;
    if (!isKeyAvailable(state.key, state.experiment)) state.key = DEFAULT_KEY;
    syncControls();
    emit('controls:data');
  });
  selKey.addEventListener('change', e => { state.key = e.target.value; emit('controls:data'); });
  $('sel-color').addEventListener('change', e => { state.colorBy = e.target.value; emit('controls:view'); });
  $('sel-filter').addEventListener('change', e => { state.filter = e.target.value; emit('controls:view'); });
  selMode.addEventListener('change', e => { state.plotMode = e.target.value; emit('controls:mode'); });
}

// Writes the state into the controls and disables the options that do not apply.
export function syncControls() {
  $('sel-dataset').value = state.dataset;
  $('sel-experiment').value = state.experiment;
  $('sel-color').value = state.colorBy;
  $('sel-filter').value = state.filter;
  $('sel-plotmode').value = state.plotMode;

  // Rhetoric keys exist only for E1x, intent keys only for E2x.
  $('sel-key').querySelectorAll('option').forEach(opt => {
    opt.disabled = !isKeyAvailable(opt.value, state.experiment);
  });
  $('sel-key').value = state.key;

  // VisLies has only misleading items: the label filter does not apply.
  const hasNegatives = Boolean(DATASETS[state.dataset].labelColumn);
  $('sel-filter').disabled = !hasNegatives;

  const ds = DATASETS[state.dataset];
  $('id-search-input').placeholder = `${ds.itemNoun} id, or id1, id2, id3 …`;
  $('mid-title').textContent = ds.itemNounPlural;
}

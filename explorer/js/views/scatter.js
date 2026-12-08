// Left panel: UMAP scatterplot with brushing, legend and selection badge.

import { DATASETS, PLOT_MODES } from '../config.js';
import {
  state, isSelected, hasSelection, clearSelection, addToSelection, selectedItemIds, modelLabel,
} from '../state.js';
import { emit } from '../events.js';
import { $, escapeHtml, truncate } from '../utils/dom.js';
import { dotColor, modelColor, MISLEADING_COLORS } from '../utils/colors.js';

const PAD = 30;

// Reshapes umapData for the current plot mode.
// A and B: one dot per (item × model). C: one dot per item, at the models' mean position.
export function buildPlotData() {
  if (state.plotMode !== 'C') {
    state.plotData = state.umapData;
    return;
  }
  const agg = new Map();
  for (const d of state.umapData) {
    if (!agg.has(d.item_id)) agg.set(d.item_id, { sx: 0, sy: 0, n: 0 });
    const a = agg.get(d.item_id);
    a.sx += d.x; a.sy += d.y; a.n += 1;
  }
  state.plotData = Array.from(agg, ([item_id, a]) => ({ item_id, model: null, x: a.sx / a.n, y: a.sy / a.n }));
}

function visibleData() {
  const { filter, itemSummary } = state;
  if (filter === 'misleading') return state.plotData.filter(d => itemSummary.get(d.item_id)?.is_misleading === true);
  if (filter === 'not_misleading') return state.plotData.filter(d => itemSummary.get(d.item_id)?.is_misleading === false);
  return state.plotData;
}

function dotClass(d, anySelected) {
  let cls = 'dot';
  if (anySelected && !isSelected(d)) cls += ' faded';
  if (isSelected(d)) cls += ' selected';
  return cls;
}

export function renderPlot() {
  const svg = d3.select('#scatter-svg');
  const wrap = $('plot-wrap');
  const W = wrap.clientWidth;
  const H = wrap.clientHeight;
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H);
  svg.selectAll('*').remove();

  const mode = PLOT_MODES.find(m => m.id === state.plotMode);
  $('plot-title').textContent = `UMAP · Mode ${mode.id} · ${mode.desc}`;

  buildPlotData();
  const data = visibleData();
  renderLegend();
  if (data.length === 0) return;

  const xScale = d3.scaleLinear().domain(d3.extent(data, d => d.x)).range([PAD, W - PAD]);
  const yScale = d3.scaleLinear().domain(d3.extent(data, d => d.y)).range([H - PAD, PAD]);
  const anySelected = hasSelection();

  svg.append('g')
    .selectAll('circle')
    .data(data)
    .join('circle')
    .attr('class', d => dotClass(d, anySelected))
    .attr('cx', d => xScale(d.x))
    .attr('cy', d => yScale(d.y))
    .attr('r', state.plotMode === 'C' ? 4 : 3)
    .attr('fill', d => dotColor(d.item_id, d.model))
    .attr('fill-opacity', 0.75)
    .on('click', (evt, d) => {
      evt.stopPropagation();
      emit('item:select', d.item_id);
    })
    .append('title')
    .text(d => (d.model ? `${d.item_id} · ${modelLabel(d.model)}` : d.item_id));

  const brush = d3.brush()
    .extent([[0, 0], [W, H]])
    .on('end', evt => {
      clearSelection();
      if (evt.selection) {
        const [[x0, y0], [x1, y1]] = evt.selection;
        for (const d of data) {
          const cx = xScale(d.x);
          const cy = yScale(d.y);
          if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1) addToSelection(d);
        }
      }
      emit('selection:change');
    });

  // The brush sits under the dots so that dots stay clickable.
  svg.insert('g', ':first-child').attr('class', 'brush').call(brush);
}

export function updateSelectionStyles() {
  const anySelected = hasSelection();
  d3.selectAll('#scatter-svg .dot').attr('class', d => dotClass(d, anySelected));
}

export function updateBadge() {
  const badge = $('sel-badge');
  const n = selectedItemIds().size;
  if (n > 0) {
    const noun = n === 1 ? DATASETS[state.dataset].itemNoun : DATASETS[state.dataset].itemNounPlural;
    const responses = state.plotMode === 'B' ? ` (${state.selectedKeys.size} responses)` : '';
    badge.textContent = `${n} ${noun}${responses}`;
    badge.style.display = 'block';
  } else {
    badge.style.display = 'none';
  }
  $('analyse-btn').disabled = n === 0;
}

function legendRow(color, label) {
  return `<div class="legend-row"><div class="swatch" style="background:${color}"></div><span>${escapeHtml(label)}</span></div>`;
}

function renderLegend() {
  const legend = $('legend');
  if (state.colorBy === 'misleading') {
    legend.innerHTML = [
      legendRow(MISLEADING_COLORS.misleading, 'Misleading'),
      legendRow(MISLEADING_COLORS.notMisleading, 'Not misleading'),
      legendRow(MISLEADING_COLORS.unknown, 'Unknown'),
    ].join('');
  } else if (state.colorBy === 'model') {
    legend.innerHTML = state.models.map(m => legendRow(modelColor(m), truncate(modelLabel(m), 22))).join('');
  } else {
    legend.innerHTML = `
      <div class="legend-row"><span class="legend-note">Low agreement → High agreement</span></div>
      <div class="legend-gradient"></div>`;
  }
}

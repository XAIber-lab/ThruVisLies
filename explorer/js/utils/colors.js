// Color encodings of the scatterplot and the detail charts.

import { state } from '../state.js';

export const MISLEADING_COLORS = {
  misleading: '#e05c5c',
  notMisleading: '#52c994',
  unknown: '#5a6070',
};

const MODEL_COLORS = d3.schemeTableau10.concat(d3.schemeDark2);

export function modelColor(model) {
  const idx = state.models.indexOf(model);
  return idx < 0 ? '#888' : MODEL_COLORS[idx % MODEL_COLORS.length];
}

export function dotColor(itemId, model) {
  const summary = state.itemSummary.get(itemId);
  switch (state.colorBy) {
    case 'misleading':
      if (!summary || summary.is_misleading == null) return MISLEADING_COLORS.unknown;
      return summary.is_misleading ? MISLEADING_COLORS.misleading : MISLEADING_COLORS.notMisleading;
    case 'mean_sim':
      return Number.isFinite(summary?.mean_sim) ? d3.interpolateRdYlGn(summary.mean_sim * 0.5 + 0.5) : MISLEADING_COLORS.unknown;
    case 'model':
      return model ? modelColor(model) : '#4f8ef7';
    default:
      return '#4f8ef7';
  }
}

// Contribution score 0–6 on a blue ramp; -1 (unsure) in grey.
export function scoreColor(value) {
  const n = Number(value);
  return n === -1 ? '#555566' : d3.interpolateBlues(n / 6);
}

export const similarityColor = d3.scaleSequential(d3.interpolateRdYlGn).domain([-0.2, 1]);

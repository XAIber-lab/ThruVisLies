// "Agreement & Scores" tab: embedding similarity between models, contribution scores,
// and the spread of the scores per category.

import { taxonomyFor } from '../../config.js';
import { state, modelLabel } from '../../state.js';
import { loadResponses } from '../../data/results.js';
import { cssVar, escapeHtml, truncate } from '../../utils/dom.js';
import { scoreColor, similarityColor } from '../../utils/colors.js';

const shortName = m => truncate(modelLabel(m), 16);

export async function renderAgreementPane(container, isCurrent) {
  const itemId = state.activeItemId;
  container.innerHTML = '<div class="empty-state">Loading…</div>';
  const responses = await loadResponses(state.dataset, state.experiment, itemId);
  if (!isCurrent()) return;

  const taxonomy = taxonomyFor(state.experiment);
  container.innerHTML = `
    <div class="agreement-sections">
      <section>
        <div class="detail-label">Embedding similarity (cosine) · semantic agreement on "${escapeHtml(state.key)}" responses</div>
        <div class="detail-sublabel">How semantically similar two models' text responses are. High similarity does not mean the same scores.</div>
        <div id="heatmap-embed" class="chart-scroll"></div>
      </section>
      <section>
        <div class="detail-label">Contribution scores · models × ${taxonomy.noun} categories</div>
        <div class="detail-sublabel">Score scale: 0 = none · 1–6 = minimal → very strong · grey = unsure (−1)</div>
        <div id="heatmap-scores" class="chart-scroll"></div>
      </section>
      <section>
        <div class="detail-label">Score distribution per category · dots = individual models · bar = standard deviation</div>
        <div class="detail-sublabel">Tall bar = disagreement between models · short bar = consensus · dot position = score</div>
        <div id="heatmap-dist" class="chart-scroll"></div>
      </section>
    </div>`;

  const colors = { dim: cssVar('--text-dim'), bg: cssVar('--bg3') };
  renderSimilarityHeatmap(container.querySelector('#heatmap-embed'), itemId, colors);

  const models = state.models.filter(m => m in responses);
  if (models.length === 0) {
    for (const id of ['#heatmap-scores', '#heatmap-dist']) {
      container.querySelector(id).innerHTML = '<div class="empty-state">No responses for this item in this experiment</div>';
    }
    return;
  }
  const categories = taxonomy.categories;
  const scores = models.map(m => categories.map(c => responses[m].categories[c.key]?.score ?? 0));
  renderScoreHeatmap(container.querySelector('#heatmap-scores'), models, categories, scores, colors);
  renderScoreDistribution(container.querySelector('#heatmap-dist'), models, categories, scores, colors);
}

// ── Section 1: model × model cosine similarity ───────────
function renderSimilarityHeatmap(el, itemId, colors) {
  const rows = state.agreement.filter(r => r.item_id === itemId);
  if (rows.length === 0) {
    el.innerHTML = '<div class="empty-state">No agreement data for this key and experiment</div>';
    return;
  }
  const models = state.models;
  const n = models.length;
  const mat = Array.from({ length: n }, () => Array(n).fill(null));
  for (const r of rows) {
    const i = models.indexOf(r.model_a);
    const j = models.indexOf(r.model_b);
    if (i >= 0 && j >= 0) { mat[i][j] = r.cosine_sim; mat[j][i] = r.cosine_sim; }
  }
  for (let k = 0; k < n; k++) mat[k][k] = 1;

  const cell = 20;
  const lpad = 110;
  const tpad = 100;
  const svg = d3.select(el).append('svg')
    .attr('width', lpad + n * cell + 10).attr('height', tpad + n * cell + 10);
  const g = svg.append('g').attr('transform', `translate(${lpad},${tpad})`);

  models.forEach((ma, i) => models.forEach((mb, j) => {
    const v = mat[i][j];
    g.append('rect')
      .attr('x', j * cell).attr('y', i * cell)
      .attr('width', cell - 1).attr('height', cell - 1)
      .attr('fill', v !== null ? similarityColor(v) : colors.bg)
      .append('title').text(`${modelLabel(ma)} × ${modelLabel(mb)}: ${v !== null ? v.toFixed(3) : 'n/a'}`);
  }));
  models.forEach((m, i) => {
    g.append('text').attr('class', 'axis-label').attr('x', -4).attr('y', i * cell + cell / 2 + 3)
      .attr('text-anchor', 'end').attr('fill', colors.dim).text(shortName(m));
    g.append('text').attr('class', 'axis-label').attr('x', i * cell + cell / 2).attr('y', -4)
      .attr('text-anchor', 'start').attr('fill', colors.dim)
      .attr('transform', `rotate(-45,${i * cell + cell / 2},-4)`).text(shortName(m));
  });
}

// ── Section 2: models × categories scores ────────────────
function renderScoreHeatmap(el, models, categories, scores, colors) {
  const cellW = 52;
  const cellH = 18;
  const lpad = 110;
  const tpad = 100;
  const nc = categories.length;
  const nm = models.length;
  const svg = d3.select(el).append('svg')
    .attr('width', lpad + nc * cellW + 10).attr('height', tpad + nm * cellH + 40);
  const g = svg.append('g').attr('transform', `translate(${lpad},${tpad})`);

  models.forEach((m, i) => categories.forEach((c, j) => {
    const v = scores[i][j];
    g.append('rect')
      .attr('x', j * cellW).attr('y', i * cellH)
      .attr('width', cellW - 1).attr('height', cellH - 1)
      .attr('fill', scoreColor(v))
      .append('title').text(`${modelLabel(m)} · ${c.label}: ${v === -1 ? 'unsure' : v}`);
    if (v !== 0) {
      g.append('text').attr('class', 'cell-label')
        .attr('x', j * cellW + cellW / 2).attr('y', i * cellH + cellH / 2 + 4)
        .attr('text-anchor', 'middle').attr('fill', v >= 3 ? '#fff' : colors.dim)
        .text(v === -1 ? '?' : String(v));
    }
  }));

  models.forEach((m, i) => {
    g.append('text').attr('class', 'axis-label').attr('x', -4).attr('y', i * cellH + cellH / 2 + 3)
      .attr('text-anchor', 'end').attr('fill', colors.dim).text(shortName(m));
  });
  categories.forEach((c, j) => {
    g.append('text').attr('class', 'axis-label').attr('x', j * cellW + cellW / 2).attr('y', -4)
      .attr('text-anchor', 'start').attr('fill', colors.dim)
      .attr('transform', `rotate(-40,${j * cellW + cellW / 2},-4)`).text(c.label);
  });

  // Legend: 0–6 and unsure.
  const legY = nm * cellH + 16;
  [0, 1, 2, 3, 4, 5, 6, -1].forEach((v, k) => {
    g.append('rect').attr('x', k * 22).attr('y', legY).attr('width', 21).attr('height', 8).attr('fill', scoreColor(v));
    g.append('text').attr('class', 'axis-label').attr('x', k * 22 + 10).attr('y', legY + 18)
      .attr('text-anchor', 'middle').attr('fill', colors.dim).text(v === -1 ? '?' : v);
  });
}

// ── Section 3: per-category dot strip and standard deviation ──
function renderScoreDistribution(el, models, categories, scores, colors) {
  const dotArea = 40;
  const gap = 8;
  const catW = 72;
  const lpad = 10;
  const tpad = 14;
  const nc = categories.length;
  const yScore = d3.scaleLinear().domain([0, 6]).range([dotArea, 0]);

  const svg = d3.select(el).append('svg').attr('width', lpad + nc * catW + 30).attr('height', tpad + dotArea + 80);
  const root = svg.append('g').attr('transform', `translate(${lpad},${tpad})`);

  categories.forEach((c, j) => {
    // Unsure answers (−1) are excluded from the statistics.
    const points = models.map((m, i) => ({ model: m, v: Number(scores[i][j]) })).filter(p => p.v >= 0);
    const values = points.map(p => p.v);
    const mean = values.length ? d3.mean(values) : 0;
    const std = values.length > 1 ? Math.sqrt(d3.mean(values, v => (v - mean) ** 2)) : 0;

    const g = root.append('g').attr('transform', `translate(${j * catW + catW / 2},0)`);
    g.append('rect')
      .attr('x', -catW / 2 + 4).attr('y', 0).attr('width', catW - 8).attr('height', dotArea)
      .attr('fill', 'none').attr('stroke', colors.dim).attr('stroke-opacity', 0.12).attr('rx', 2);

    if (points.length > 0) {
      const meanY = yScore(mean);
      const stdPx = std * (dotArea / 6);
      g.append('rect').attr('class', 'std-bar')
        .attr('x', -8).attr('y', Math.max(0, meanY - stdPx))
        .attr('width', 16).attr('height', Math.min(dotArea, stdPx * 2 + 1));
      g.append('line').attr('class', 'mean-line').attr('x1', -14).attr('x2', 14).attr('y1', meanY).attr('y2', meanY);

      points.forEach((p, k) => {
        g.append('circle')
          .attr('class', p.v === 0 ? 'score-dot zero' : 'score-dot')
          .attr('cx', (k % 5 - 2) * 2.5).attr('cy', yScore(p.v)).attr('r', 3)
          .append('title').text(`${modelLabel(p.model)}: ${p.v}`);
      });
    }

    const words = c.label.split(' ');
    words.forEach((w, wi) => {
      g.append('text').attr('class', 'axis-label').attr('x', 0).attr('y', dotArea + gap + 10 + wi * 10)
        .attr('text-anchor', 'middle').attr('fill', colors.dim).text(w);
    });
    g.append('text').attr('class', 'std-label').attr('x', 0).attr('y', dotArea + gap + 12 + words.length * 10)
      .attr('text-anchor', 'middle').text(`σ=${std.toFixed(1)}`);
  });

  [0, 3, 6].forEach(v => {
    root.append('text').attr('class', 'axis-label').attr('x', nc * catW + 6).attr('y', yScore(v) + 3)
      .attr('fill', colors.dim).text(v);
  });
  root.append('text').attr('class', 'axis-label').attr('x', nc * catW + 6).attr('y', -2)
    .attr('fill', colors.dim).text('score');
}

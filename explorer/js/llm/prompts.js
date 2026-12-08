// Prompts of the LLM analysis tab: one item across all models, or a brushed cluster of items.

import { DATASETS, getExperiment, taxonomyFor } from '../config.js';
import { state, modelLabel } from '../state.js';

const RULE = '═'.repeat(55);

function verdictLabel(isMisleading) {
  return isMisleading ? '⚠ misleading' : '✓ not misleading';
}

function scoreText(score) {
  if (score === -1) return 'unsure';
  if (score === 0) return 'none (0)';
  return `${score}/6`;
}

// Per-category statistics across models.
function scoreStatistics(responses, models, taxonomy) {
  const lines = [];
  for (const { key, label } of taxonomy.categories) {
    const scored = models
      .map(m => ({ m: modelLabel(m), v: Number(responses[m].categories[key]?.score ?? 0) }))
      .filter(x => x.v >= 0);
    if (scored.length === 0) continue;
    const values = scored.map(x => x.v);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const std = Math.sqrt(values.map(v => (v - mean) ** 2).reduce((a, b) => a + b, 0) / values.length);
    const activated = values.filter(v => v > 0).length;
    const ranked = [...scored].sort((a, b) => b.v - a.v);
    lines.push(
      `  ${label} (${key.replace(/_/g, ' ')}):\n`
      + `    Activated by ${activated}/${models.length} models · mean=${mean.toFixed(2)} · σ=${std.toFixed(2)} · range=[${Math.min(...values)}–${Math.max(...values)}]\n`
      + `    Highest: ${ranked.slice(0, 3).map(x => `${x.m}(${x.v})`).join(', ')}\n`
      + `    Lowest:  ${ranked.slice(-2).reverse().map(x => `${x.m}(${x.v})`).join(', ')}`,
    );
  }
  return lines.join('\n\n') || '  (no score data)';
}

function taxonomyBlock(response, taxonomy) {
  return taxonomy.categories.map(({ key }) => {
    const c = response.categories[key];
    if (!c) return null;
    const why = (c.why || '').trim();
    const whyText = why ? `\n     Explanation: "${why.substring(0, 180)}${why.length > 180 ? '…' : ''}"` : '';
    return `  • ${key.replace(/_/g, ' ')}: ${scoreText(c.score)}${whyText}`;
  }).filter(Boolean).join('\n') || '  (no taxonomy data)';
}

export function buildItemPrompt({ itemId, item, summary, responses }) {
  const ds = DATASETS[state.dataset];
  const experiment = getExperiment(state.experiment);
  const taxonomy = taxonomyFor(state.experiment);
  const isRhetoric = experiment.topic === 'rhetoric';
  const models = state.models.filter(m => m in responses);

  let nTrue = 0; let nFalse = 0; let nUnknown = 0;
  models.forEach(m => {
    const v = responses[m].is_misleading;
    if (v === true) nTrue++; else if (v === false) nFalse++; else nUnknown++;
  });

  const perModel = models.map(m => {
    const r = responses[m];
    const analysis = r.analysis.substring(0, 350);
    const why = r.why_misleading.substring(0, 250);
    return [
      `Model: ${modelLabel(m)}`,
      `  Verdict: ${verdictLabel(r.is_misleading)}`,
      analysis ? `  Analysis: "${analysis}${r.analysis.length > 350 ? '…' : ''}"` : '',
      why ? `  Why misleading: "${why}${r.why_misleading.length > 250 ? '…' : ''}"` : '',
      `  ${taxonomy.label} scores:`,
      taxonomyBlock(r, taxonomy),
    ].filter(Boolean).join('\n');
  }).join(`\n\n${'─'.repeat(60)}\n\n`);

  const groundTruth = item ? (item.isMisleading ? 'YES' : 'NO') : 'unknown';

  return `You are an expert in data visualization research, media studies, and large language model evaluation. You are performing a deep analytical study of how ${models.length} state-of-the-art multimodal LLMs reason about ${ds.promptSubject}.

${RULE}
ITEM CONTEXT
${RULE}
Dataset:    ${ds.label}
Item ID:    ${itemId}
Experiment: ${experiment.id} (${isRhetoric ? 'Rhetoric task' : 'Authorial intent task'})
Caption:    ${item?.caption || '(unavailable)'}
Ground truth misleading: ${groundTruth}
Embedding cosine agreement (${state.key}): ${summary ? `${(summary.mean_sim * 100).toFixed(1)}%` : 'N/A'}

${RULE}
VERDICT SUMMARY ACROSS ${models.length} MODELS
${RULE}
${nTrue} misleading / ${nFalse} not misleading / ${nUnknown} unknown

${RULE}
${taxonomy.label.toUpperCase()} SCORE STATISTICS (per category)
Scores: 0=none, 1=minimal, 2=limited, 3=moderate, 4=considerable, 5=strong, 6=very strong
${RULE}
${scoreStatistics(responses, models, taxonomy)}

${RULE}
FULL PER-MODEL RESPONSES WITH TAXONOMY SCORES
${RULE}
${perModel}

${RULE}
YOUR ANALYSIS TASK
${RULE}
Please provide a thorough, structured analysis covering:

1. VERDICT AGREEMENT
   - Do models agree on whether this visualization is misleading?
   - If there is disagreement, which models dissent and what distinguishes their reasoning?
   - Is the majority verdict consistent with the ground truth?

2. ${taxonomy.label.toUpperCase()} PATTERNS
   - Which ${taxonomy.noun} categories were most frequently activated (high mean score)?
   - Which categories show the highest inter-model disagreement (high σ)?
   - Which categories show strong consensus (low σ, consistent scores)?
   - Are there categories where only a minority of models activated them, and do those models share a common reasoning pattern?

3. DIVERGENCE DEEP DIVE
   - Identify the most striking disagreements: which specific model pairs diverge most, on which categories, and why?
   - For the most contested category, compare the verbatim explanations of agreeing vs disagreeing models. What do they notice differently about the visualization?
   - Is there a pattern in which types of models (by size, architecture family, or training) tend to agree with each other?

4. CONVERGENCE PATTERNS
   - What elements of the visualization did nearly all models mention or focus on?
   - Is there a "common narrative" that most models share, even if they differ on scores?
   - Which specific visual or textual features appear in multiple models' explanations?

5. QUALITY AND DEPTH ASSESSMENT
   - Which models provided the most specific, grounded explanations (citing concrete visual elements)?
   - Which models were vague or generic?
   - Are there cases where a model's score and its textual explanation are internally inconsistent?

6. RESEARCH IMPLICATIONS
   - What does the pattern of agreement/disagreement on this item suggest about LLM capabilities in detecting this type of misleading visualization?
   - If you were to select this item as an illustrative example for a research paper, what point would it best illustrate?

Be analytical, specific, and cite model names and scores when making claims. Structure your response clearly with the numbered sections above.`;
}

// Short context of one item for the cluster prompt.
export function clusterItemContext(itemId, item, summary, responses) {
  const verdicts = state.models.filter(m => m in responses)
    .map(m => `${modelLabel(m)}: ${responses[m].is_misleading ? 'misleading' : 'not misleading'}`)
    .join(', ');
  return `Item ${itemId} (mean agreement: ${summary ? (summary.mean_sim * 100).toFixed(0) : '?'}%):
  Caption: ${(item?.caption || '(n/a)').substring(0, 120)}
  Verdicts: ${verdicts}`;
}

export function buildClusterPrompt({ ids, contexts, meanSim, minSim, misleadingCount }) {
  const ds = DATASETS[state.dataset];
  return `You are a visualization research expert. You are analyzing a cluster of ${ids.length} ${ds.itemNounPlural} from the ${ds.label} dataset, each containing a data visualization, selected because they share similar embedding geometry in the "${state.key}" embedding space (experiment: ${state.experiment}).

Cluster statistics:
- Items: ${ids.length} (showing ${contexts.length} sampled)
- Misleading: ${misleadingCount} / ${ids.length}
- Mean inter-model agreement: ${meanSim}%
- Min agreement: ${minSim}%

Sampled items:
${contexts.join('\n\n')}

Please analyze:
1. What common visual or rhetorical features likely caused these items to cluster together?
2. Is model agreement high or low in this cluster, and what does that suggest about this type of visualization?
3. Are the misleading and non-misleading items separable within this cluster, or mixed?
4. What would make this cluster analytically useful for studying LLM reasoning on misleading visualizations?

Be specific and concise.`;
}

// Placeholder shown when no API key is configured.
export function mockClusterAnalysis({ ids, meanSim, minSim, misleadingCount }) {
  const agreement = Number(meanSim);
  let reading;
  if (agreement > 70) reading = 'The high mean agreement suggests models converged on similar reasoning for these items: this cluster may represent visualizations with clear, unambiguous misleading mechanisms.';
  else if (agreement > 40) reading = 'The moderate agreement level suggests partial consensus: some model pairs agree while others diverge, possibly reflecting ambiguity in the underlying misleading technique.';
  else reading = 'The low agreement level suggests substantial disagreement between models: this cluster may contain complex or ambiguous visualizations that challenge model reasoning.';

  return `[MOCK RESPONSE · configure an API key in the LLM Analysis tab to get a real response]

Cluster Analysis: ${ids.length} items · key: ${state.key} · experiment: ${state.experiment}

━━━ Cluster Characteristics ━━━

This cluster contains ${ids.length} items with a mean inter-model agreement of ${meanSim}% and minimum agreement of ${minSim}%. ${misleadingCount} of ${ids.length} items are labeled misleading (${(misleadingCount / ids.length * 100).toFixed(0)}%).

━━━ Hypothetical Interpretation ━━━

Items clustering together in the "${state.key}" embedding space likely share similar semantic patterns in how models discussed this dimension. ${reading}

━━━ Suggested Next Steps ━━━

• Open individual items to inspect the agreement heatmap and compare model responses
• Filter by misleading/not-misleading to check if the cluster is semantically coherent
• Compare with another experiment (e.g., E1B) to see if providing the verdict label changes the clustering

━━━ Note ━━━
This is a placeholder. Set your API key, model, and provider in the LLM Analysis tab, then click "Run analysis" on a specific item or run the cluster analysis again with the "Analyze selection with LLM" button.`;
}

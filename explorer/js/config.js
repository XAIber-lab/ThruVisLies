// Static configuration: data sources, datasets, experiments, embedding keys and taxonomies.
// Everything dataset-specific lives here, so adding a corpus means adding one entry to DATASETS.

export const HF_DATASETS = 'https://huggingface.co/datasets';
export const HF_VIEWER = 'https://datasets-server.huggingface.co';

// Model outputs, model list and explorer data (UMAP projections, model agreement).
export const RESULTS = {
  repo: 'XAIber-lab/thruvislies-results',
  revision: 'v1.0',
};

export function hfFileUrl(repo, revision, path) {
  return `${HF_DATASETS}/${repo}/resolve/${revision}/${path}`;
}

export function resultsUrl(path) {
  return hfFileUrl(RESULTS.repo, RESULTS.revision, path);
}

// ── Datasets ─────────────────────────────────────────────
// Items are read through the Hugging Face dataset viewer, which serves the default branch
// of the dataset repo; the v1.0 tags of the two datasets point to that same commit.
// detailFields: shown in the "Image & Caption" tab (type: text | date | link | list).
export const DATASETS = {
  covid19: {
    label: 'COVID-19 posts on X',
    short: 'COVID-19',
    itemNoun: 'post',
    itemNounPlural: 'posts',
    resultsDir: 'covid19',
    idColumn: 'tweet_id',
    captionColumn: 'text',
    labelColumn: 'is_misleading',
    previewColumn: 'text',
    source: { repo: 'XAIber-lab/thruvislies-covid19' },
    viewerPageSize: 100,
    detailFields: [
      { column: 'author', label: 'Author', type: 'text' },
      { column: 'date', label: 'Date', type: 'date' },
      { column: 'tweet_url', label: 'Post', type: 'link' },
      { column: 'design_violations', label: 'Design violations', type: 'list' },
      { column: 'reasoning_errors', label: 'Reasoning errors', type: 'list' },
    ],
    promptSubject: 'a COVID-19 visualization shared on X (Twitter), which may or may not be misleading',
  },
  vislies: {
    label: 'VisLies gallery',
    short: 'VisLies',
    itemNoun: 'visualization',
    itemNounPlural: 'visualizations',
    resultsDir: 'vislies',
    idColumn: 'id',
    captionColumn: 'caption',
    labelColumn: null, // every VisLies visualization is misleading
    previewColumn: 'title',
    source: { repo: 'XAIber-lab/vislies-gallery' },
    viewerPageSize: 25, // rows carry original-resolution images: small pages build faster
    detailFields: [
      { column: 'title', label: 'Title', type: 'text' },
      { column: 'year', label: 'Year', type: 'text' },
      { column: 'lies_trick', label: 'How it misleads', type: 'text' },
      { column: 'image_url', label: 'Original image', type: 'link' },
    ],
    promptSubject: 'a misleading visualization from the VisLies gallery, curated by the IEEE VIS community',
  },
};

export const DEFAULT_DATASET = 'covid19';

// ── Experiments ──────────────────────────────────────────
// Conditions: A spontaneous, B identification, C anchored explanation.
export const EXPERIMENTS = [
  { id: 'E1A', topic: 'rhetoric', label: 'E1A · Rhetoric · A spontaneous' },
  { id: 'E1B', topic: 'rhetoric', label: 'E1B · Rhetoric · B identification' },
  { id: 'E1C', topic: 'rhetoric', label: 'E1C · Rhetoric · C anchored' },
  { id: 'E2A', topic: 'intent', label: 'E2A · Intent · A spontaneous' },
  { id: 'E2B', topic: 'intent', label: 'E2B · Intent · B identification' },
  { id: 'E2C', topic: 'intent', label: 'E2C · Intent · C anchored' },
];

export function getExperiment(id) {
  return EXPERIMENTS.find(e => e.id === id) ?? EXPERIMENTS[0];
}

// ── Taxonomies ───────────────────────────────────────────
export const TAXONOMIES = {
  rhetoric: {
    label: 'Visualization rhetoric',
    noun: 'rhetoric',
    categories: [
      { key: 'information_access_rhetoric', label: 'Info Access' },
      { key: 'provenance_rhetoric', label: 'Provenance' },
      { key: 'mapping_rhetoric', label: 'Mapping' },
      { key: 'linguistic_based_rhetoric', label: 'Linguistic' },
      { key: 'procedural_rhetoric', label: 'Procedural' },
    ],
  },
  intent: {
    label: 'Authorial intent',
    noun: 'intent',
    categories: [
      { key: 'aesthetic_driven_misrepresentation', label: 'Aesthetic' },
      { key: 'bias_exploitation', label: 'Bias Exploit.' },
      { key: 'claim_supporting_manipulation', label: 'Claim Manip.' },
      { key: 'context_distortion', label: 'Context Dist.' },
      { key: 'deliberate_reader_confusion', label: 'Reader Conf.' },
      { key: 'lack_of_visualization_literacy', label: 'Viz Literacy' },
      { key: 'selective_reporting', label: 'Selective Rep.' },
      { key: 'space_and_format_constraints', label: 'Space Constr.' },
      { key: 'unintentional_context_omission', label: 'Uninten. Omit.' },
    ],
  },
};

export function taxonomyFor(experimentId) {
  return TAXONOMIES[getExperiment(experimentId).topic];
}

export function categoryLabel(key) {
  for (const t of Object.values(TAXONOMIES)) {
    const c = t.categories.find(c => c.key === key);
    if (c) return c.label;
  }
  return key.replace(/_/g, ' ');
}

// ── Embedding keys (which part of the responses was embedded) ──
// topic: null means available in every experiment; otherwise only in that topic's experiments.
export const KEY_GROUPS = [
  {
    label: 'Analysis', topic: null, keys: [
      ['a___analysis', 'analysis'],
      ['a___whymis', 'why misleading'],
      ['a___analysis_whymis', 'analysis + why misleading'],
      ['a___full_response', 'full response'],
      ['a___behavior_signature', 'behavior signature'],
    ],
  },
  {
    label: 'Rhetoric', topic: 'rhetoric', keys: [
      ['r___all', 'rhetoric (all)'],
      ['r___information_access_rhetoric', 'info access'],
      ['r___mapping_rhetoric', 'mapping'],
      ['r___linguistic_based_rhetoric', 'linguistic'],
      ['r___provenance_rhetoric', 'provenance'],
      ['r___procedural_rhetoric', 'procedural'],
    ],
  },
  {
    label: 'Intent', topic: 'intent', keys: [
      ['i___all', 'intent (all)'],
      ['i___aesthetic_driven_misrepresentation', 'aesthetic misrep.'],
      ['i___bias_exploitation', 'bias exploitation'],
      ['i___claim_supporting_manipulation', 'claim manipulation'],
      ['i___context_distortion', 'context distortion'],
      ['i___deliberate_reader_confusion', 'reader confusion'],
      ['i___lack_of_visualization_literacy', 'viz literacy'],
      ['i___selective_reporting', 'selective reporting'],
      ['i___space_and_format_constraints', 'space constraints'],
      ['i___unintentional_context_omission', 'uninten. omission'],
    ],
  },
  {
    label: 'Extracted Spans', topic: null, keys: [
      ['e___causal_reasoning', 'causal reasoning'],
      ['e___evidence', 'evidence'],
      ['e___interpretive_conclusion', 'conclusion'],
      ['e___uncertainty', 'uncertainty'],
      ['e___visual_focus', 'visual focus'],
      ['e___caption_reasoning', 'caption reasoning'],
      ['e___data_claim_gap', 'data claim gap'],
      ['e___normative_baseline', 'normative baseline'],
      ['e___intent_attribution', 'intent attribution'],
      ['e___viewer_impact', 'viewer impact'],
    ],
  },
];

export const DEFAULT_KEY = 'a___whymis';

export function isKeyAvailable(key, experimentId) {
  const group = KEY_GROUPS.find(g => g.keys.some(([k]) => k === key));
  if (!group) return false;
  return group.topic === null || group.topic === getExperiment(experimentId).topic;
}

// ── Plot modes ───────────────────────────────────────────
export const PLOT_MODES = [
  { id: 'A', label: 'A · by item (all models)', desc: 'one dot per (item × model) · brush selects all model dots of the matched items' },
  { id: 'B', label: 'B · per response', desc: 'one dot per (item × model) · brush selects only the brushed dots' },
  { id: 'C', label: 'C · per item (avg)', desc: 'one dot per item · position averaged across models' },
];

// ── LLM analysis defaults ────────────────────────────────
export const LLM_DEFAULT_MODELS = {
  anthropic: 'claude-sonnet-4-20250514',
  openai: 'gpt-5.4',
  local: 'openai/gpt-oss-120b',
};
export const LLM_DEFAULT_ENDPOINT = 'http://localhost:11434/v1';

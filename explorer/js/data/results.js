// Model outputs and explorer data from the results repo: model list, UMAP projections,
// pairwise model agreement and the models' responses.

import { DATASETS, TAXONOMIES, resultsUrl } from '../config.js';
import { query, registerRemoteFile, sqlString } from '../db.js';

// models.csv: nickname, name, provider, architecture, parameters, size group, …
export async function loadModels() {
  const rows = await query(`SELECT * FROM read_csv_auto('${resultsUrl('models.csv')}')`);
  return rows.map(r => ({ ...r, model: String(r.model) }));
}

// 2D UMAP projection of the response embeddings for one key and experiment.
export async function loadProjection(datasetKey, key, experiment) {
  const dir = DATASETS[datasetKey].resultsDir;
  const url = resultsUrl(`explorer/${dir}/umap/${key}/${experiment}.parquet`);
  const rows = await query(`SELECT image_id, model, x, y FROM read_parquet('${url}')`);
  return rows
    .map(r => ({
      item_id: String(r.image_id),
      model: r.model == null ? null : String(r.model),
      x: Number(r.x),
      y: Number(r.y),
    }))
    .filter(r => Number.isFinite(r.x) && Number.isFinite(r.y));
}

// Cosine similarity between the embeddings of every pair of models, per item.
export async function loadAgreement(datasetKey, key, experiment) {
  const dir = DATASETS[datasetKey].resultsDir;
  const url = resultsUrl(`explorer/${dir}/model_agreement/${key}/${experiment}.parquet`);
  const rows = await query(`SELECT image_id, model_a, model_b, cosine_sim FROM read_parquet('${url}')`);
  return rows.map(r => ({
    item_id: String(r.image_id),
    model_a: String(r.model_a),
    model_b: String(r.model_b),
    cosine_sim: Number(r.cosine_sim),
  }));
}

// ── Responses ────────────────────────────────────────────
// The responses files are sorted by model, so one item's 16 responses are spread over
// nearly every row group: downloading the whole file once is cheaper than range requests.

const responseCache = new Map(); // `${dataset}/${experiment}/${item}` → Promise<object>

export function loadResponses(datasetKey, experiment, itemId) {
  const cacheKey = `${datasetKey}/${experiment}/${itemId}`;
  if (!responseCache.has(cacheKey)) {
    const promise = fetchResponses(datasetKey, experiment, itemId);
    promise.catch(() => responseCache.delete(cacheKey));
    responseCache.set(cacheKey, promise);
  }
  return responseCache.get(cacheKey);
}

export function prefetchResponses(datasetKey, experiment) {
  return registerRemoteFile(responsesUrl(datasetKey, experiment));
}

function responsesUrl(datasetKey, experiment) {
  return resultsUrl(`${DATASETS[datasetKey].resultsDir}/${experiment}.parquet`);
}

// Returns { model → { model, is_misleading, analysis, why_misleading, categories: { key → { score, why } } } }.
async function fetchResponses(datasetKey, experiment, itemId) {
  const ds = DATASETS[datasetKey];
  const file = await registerRemoteFile(responsesUrl(datasetKey, experiment));
  const rows = await query(
    `SELECT * FROM read_parquet('${file}') WHERE "${ds.idColumn}" = ${sqlString(itemId)}`,
  );
  const result = {};
  for (const r of rows) {
    const categories = {};
    for (const taxonomy of Object.values(TAXONOMIES)) {
      for (const { key } of taxonomy.categories) {
        if (`${key}_score` in r) {
          categories[key] = { score: Number(r[`${key}_score`]), why: r[`${key}_why`] ?? '' };
        }
      }
    }
    result[String(r.model)] = {
      model: String(r.model),
      is_misleading: r.is_misleading,
      analysis: r.analysis ?? '',
      why_misleading: r.why_misleading ?? '',
      categories,
    };
  }
  return result;
}

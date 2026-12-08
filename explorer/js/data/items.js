// Items of a dataset (posts or visualizations): ground-truth label, caption, details and images.
//
// They are read through the Hugging Face dataset viewer API, which serves the rows of the
// dataset repo in pages (fetched in parallel) together with a link to each image.
// Reading the parquet files with DuckDB instead would need one HTTP request per column and
// row group, in sequence, and would download whole row groups of images to show one.

import { DATASETS, HF_VIEWER } from '../config.js';

const RETRY_DELAYS_MS = [1000, 3000, 6000];
const itemCache = new Map(); // dataset key → Promise<Map<item_id, item>>

function viewerUrl(endpoint, repo, params) {
  const query = new URLSearchParams({ dataset: repo, config: 'default', split: 'train', ...params });
  return `${HF_VIEWER}/${endpoint}?${query}`;
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// The viewer can time out while it builds a page for the first time. Its error responses
// carry no CORS header, so the browser reports them as "Failed to fetch": retry a few times.
async function fetchJson(url) {
  let lastError;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    if (attempt > 0) await sleep(RETRY_DELAYS_MS[attempt - 1]);
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
      lastError = new Error(`HTTP ${response.status}`);
    } catch (e) {
      lastError = e;
    }
  }
  throw new Error(`the Hugging Face dataset viewer did not answer (${lastError.message}). Click reset to try again`);
}

export function loadItems(datasetKey) {
  if (!itemCache.has(datasetKey)) {
    const promise = fetchItems(datasetKey);
    promise.catch(() => itemCache.delete(datasetKey));
    itemCache.set(datasetKey, promise);
  }
  return itemCache.get(datasetKey);
}

async function fetchItems(datasetKey) {
  const ds = DATASETS[datasetKey];
  const repo = ds.source.repo;
  const pageSize = ds.viewerPageSize;

  const first = await fetchJson(viewerUrl('rows', repo, { offset: 0, length: pageSize }));
  const total = first.num_rows_total;
  const offsets = [];
  for (let offset = pageSize; offset < total; offset += pageSize) offsets.push(offset);
  const pages = [first, ...await Promise.all(
    offsets.map(offset => fetchJson(viewerUrl('rows', repo, { offset, length: pageSize }))),
  )];

  const items = new Map();
  for (const page of pages) {
    for (const { row_idx: rowIndex, row } of page.rows) {
      const id = String(row[ds.idColumn]);
      const fields = {};
      ds.detailFields.forEach(f => { fields[f.column] = row[f.column]; });
      items.set(id, {
        id,
        rowIndex,
        isMisleading: ds.labelColumn ? Boolean(row[ds.labelColumn]) : true,
        caption: row[ds.captionColumn] ?? null,
        preview: row[ds.previewColumn] ?? '',
        imageUrl: row.image?.src ?? null,
        fields,
      });
    }
  }
  if (items.size !== total) console.warn(`${datasetKey}: loaded ${items.size} of ${total} rows`);
  return items;
}

// The viewer's image links are signed and expire: this asks for a fresh link for one row.
export async function refreshImageUrl(datasetKey, item) {
  const ds = DATASETS[datasetKey];
  try {
    const page = await fetchJson(viewerUrl('rows', ds.source.repo, { offset: item.rowIndex, length: 1 }));
    item.imageUrl = page.rows?.[0]?.row?.image?.src ?? null;
  } catch {
    item.imageUrl = null;
  }
  return item.imageUrl;
}

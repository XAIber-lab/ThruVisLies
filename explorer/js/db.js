// DuckDB-WASM bootstrap and query helpers.

import * as duckdb from 'https://cdn.jsdelivr.net/npm/@duckdb/duckdb-wasm@1.29.0/+esm';

let db = null;
let conn = null;
const registeredFiles = new Map(); // url → Promise<local file name>

export async function initDuckDB() {
  const bundle = await duckdb.selectBundle(duckdb.getJsDelivrBundles());
  const workerUrl = URL.createObjectURL(
    new Blob([`importScripts("${bundle.mainWorker}");`], { type: 'text/javascript' }),
  );
  const worker = new Worker(workerUrl);
  db = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING), worker);
  await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
  URL.revokeObjectURL(workerUrl);
  conn = await db.connect();
  await conn.query('SET enable_http_metadata_cache=true; SET enable_object_cache=true;');
}

// Quotes a value for use as a SQL string literal.
export function sqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

// Runs a query and returns plain objects (BigInt converted to Number, Arrow lists to arrays).
export async function query(sql) {
  const result = await conn.query(sql);
  const names = result.schema.fields.map(f => f.name);
  return result.toArray().map(row => {
    const obj = {};
    for (const name of names) obj[name] = toPlain(row[name]);
    return obj;
  });
}

function toPlain(value) {
  if (typeof value === 'bigint') return Number(value);
  if (value && typeof value === 'object' && typeof value.toArray === 'function' && !(value instanceof Uint8Array)) {
    return Array.from(value.toArray(), toPlain);
  }
  return value;
}

// Downloads a remote file once and registers it in DuckDB's memory, returning the name to use
// in read_parquet(). Worth it when most queries would touch most of the file anyway.
export function registerRemoteFile(url) {
  if (!registeredFiles.has(url)) {
    const name = `f${registeredFiles.size}_${url.split('/').pop()}`;
    const promise = (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      const buffer = new Uint8Array(await response.arrayBuffer());
      await db.registerFileBuffer(name, buffer);
      return name;
    })();
    promise.catch(() => registeredFiles.delete(url));
    registeredFiles.set(url, promise);
  }
  return registeredFiles.get(url);
}

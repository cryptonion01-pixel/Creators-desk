// Creator Desk storage.
// - With DATABASE_URL (any Postgres, e.g. Neon) data is saved for good.
// - Without it, data lives in memory and is lost on restart. The app says so on screen.
// One generic table keeps this simple: (owner, kind, id) -> JSON document.

const URL_ = process.env.DATABASE_URL || '';
let pool = null;
let pgError = '';
const mem = new Map(); // owner|kind|id -> { data, updated }

if (URL_) {
  try {
    const { Pool } = require('pg');
    pool = new Pool({
      connectionString: URL_,
      max: 4,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 15000,
      ssl: /sslmode=/.test(URL_) ? undefined : { rejectUnauthorized: false }
    });
    pool.on('error', e => { pgError = String(e.message || e).slice(0, 160); });
  } catch (e) {
    pgError = 'The "pg" package is not installed. Run npm install.';
    pool = null;
  }
}

let ready = null;
function init() {
  if (!pool) return Promise.resolve(false);
  if (!ready) {
    ready = pool.query(
      'CREATE TABLE IF NOT EXISTS docs (' +
      'owner TEXT NOT NULL, kind TEXT NOT NULL, id TEXT NOT NULL, data JSONB NOT NULL, ' +
      'updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (owner, kind, id))'
    ).then(() => { pgError = ''; return true; })
      .catch(e => { pgError = String(e.message || e).slice(0, 160); ready = null; return false; });
  }
  return ready;
}

const key = (o, k, i) => o + '|' + k + '|' + i;

async function usePg() { return pool ? init() : false; }

async function get(owner, kind, id) {
  if (await usePg()) {
    const r = await pool.query('SELECT data FROM docs WHERE owner=$1 AND kind=$2 AND id=$3', [owner, kind, id]);
    return r.rows[0] ? r.rows[0].data : null;
  }
  const h = mem.get(key(owner, kind, id));
  return h ? JSON.parse(JSON.stringify(h.data)) : null;
}

async function put(owner, kind, id, data) {
  if (await usePg()) {
    await pool.query(
      'INSERT INTO docs (owner, kind, id, data, updated_at) VALUES ($1,$2,$3,$4,now()) ' +
      'ON CONFLICT (owner, kind, id) DO UPDATE SET data=EXCLUDED.data, updated_at=now()',
      [owner, kind, id, JSON.stringify(data)]
    );
    return data;
  }
  mem.set(key(owner, kind, id), { data: JSON.parse(JSON.stringify(data)), updated: Date.now() });
  if (mem.size > 5000) mem.delete(mem.keys().next().value);
  return data;
}

async function list(owner, kind, limit = 200) {
  if (await usePg()) {
    const r = await pool.query('SELECT data FROM docs WHERE owner=$1 AND kind=$2 ORDER BY updated_at DESC LIMIT $3', [owner, kind, limit]);
    return r.rows.map(x => x.data);
  }
  const out = [];
  for (const [k, v] of mem) if (k.startsWith(owner + '|' + kind + '|')) out.push(v);
  return out.sort((a, b) => b.updated - a.updated).slice(0, limit).map(x => JSON.parse(JSON.stringify(x.data)));
}

async function del(owner, kind, id) {
  if (await usePg()) {
    await pool.query('DELETE FROM docs WHERE owner=$1 AND kind=$2 AND id=$3', [owner, kind, id]);
    return;
  }
  mem.delete(key(owner, kind, id));
}

async function status() {
  if (!URL_) return { persistent: false, mode: 'memory', note: 'DATABASE_URL is not set. Your work is kept in memory and is lost when the server restarts.' };
  const ok = await init();
  if (ok) return { persistent: true, mode: 'postgres', note: '' };
  return { persistent: false, mode: 'memory', note: 'Could not reach the database' + (pgError ? ': ' + pgError : '.') + ' Working in memory until it is fixed.' };
}

module.exports = { get, put, list, del, status };

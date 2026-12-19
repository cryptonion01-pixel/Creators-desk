// Creator Desk server.
// - Keeps your Google and YouTube keys private.
// - Signs you in with Google and talks to YouTube for you.
// - Remembers recent answers so you spend as little daily quota as possible.

const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const KEY = process.env.YOUTUBE_API_KEY || '';
const PORT = process.env.PORT || 3000;
const LIMIT = Number(process.env.DAILY_QUOTA || 10000);
const ACCESS_CODE = process.env.ACCESS_CODE || '';
const G_ID = process.env.GOOGLE_CLIENT_ID || '';
const G_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';
const SESSION_SECRET = process.env.SESSION_SECRET || '';
const ALLOWED = (process.env.ALLOWED_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
const OAUTH = !!(G_ID && G_SECRET && SESSION_SECRET.length >= 16);
const OAUTH_ISSUE = (G_ID || G_SECRET) && !OAUTH
  ? (!G_ID || !G_SECRET ? 'Add both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.' : 'Add SESSION_SECRET (at least 16 random characters).')
  : '';
const SCOPES = [
  'openid', 'email', 'profile',
  'https://www.googleapis.com/auth/youtube.force-ssl',
  'https://www.googleapis.com/auth/yt-analytics.readonly'
].join(' ');
const SESSION_DAYS = 30;

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/* ---------- quota counter (YouTube resets at midnight Pacific time) ---------- */
const pacificDay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
let quota = { day: pacificDay(), used: 0 };
function rollQuota() {
  const d = pacificDay();
  if (quota.day !== d) quota = { day: d, used: 0 };
}

/* ---------- small in-memory cache ---------- */
const cache = new Map();
async function cached(key, ttlMs, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < ttlMs) return hit.v;
  const v = await fn();
  cache.set(key, { t: Date.now(), v });
  if (cache.size > 500) cache.delete(cache.keys().next().value);
  return v;
}

/* ---------- sealed cookies (AES-256-GCM). No database needed. ---------- */
const ckey = crypto.createHash('sha256').update('cd1:' + SESSION_SECRET).digest();
function seal(obj) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', ckey, iv);
  const enc = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString('base64url');
}
function unseal(tok) {
  try {
    const b = Buffer.from(String(tok), 'base64url');
    if (b.length < 30) return null;
    const d = crypto.createDecipheriv('aes-256-gcm', ckey, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8'));
  } catch (e) { return null; }
}
function readCookies(req) {
  const o = {};
  (req.headers.cookie || '').split(';').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) { try { o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); } catch (e) { /* ignore */ } }
  });
  return o;
}
function putCookie(req, res, name, val, maxAge) {
  const parts = [name + '=' + encodeURIComponent(val), 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=' + maxAge];
  if (req.secure) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}
const dropCookie = (req, res, name) => putCookie(req, res, name, '', 0);

function getSession(req) {
  if (!OAUTH) return null;
  const tok = readCookies(req).cd_session;
  if (!tok) return null;
  const s = unseal(tok);
  if (!s || !s.rt || !s.email || s.exp < Date.now()) return null;
  if (ALLOWED.length && !ALLOWED.includes(String(s.email).toLowerCase())) return null;
  return s;
}
const redirectUri = req => (process.env.BASE_URL ? process.env.BASE_URL.replace(/\/$/, '') : req.protocol + '://' + req.get('host')) + '/auth/callback';
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const sameSecret = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(String(a)).digest(), crypto.createHash('sha256').update(String(b)).digest());

/* ---------- Google calls ---------- */
function mapGoogleError(status, j, hint) {
  const err = (j && j.error) || {};
  const reason = (err.errors && err.errors[0] && err.errors[0].reason) || err.status || '';
  const msg = err.message || String(status);
  if (reason === 'quotaExceeded' || (reason === 'rateLimitExceeded' && status === 403)) { quota.used = LIMIT; return new HttpError(429, 'YouTube says today\'s quota is used up. It resets at midnight Pacific time.'); }
  if (reason === 'keyInvalid' || reason === 'API_KEY_INVALID') return new HttpError(503, 'The YouTube API key is not valid. Check it in Google Cloud.');
  if (reason === 'accessNotConfigured' || reason === 'SERVICE_DISABLED' || /has not been used|is disabled/i.test(msg)) {
    return new HttpError(503, hint === 'analytics'
      ? 'The YouTube Analytics API is not switched on. Enable "YouTube Analytics API" in Google Cloud (see README).'
      : 'YouTube Data API v3 is not switched on for this project. Enable it in Google Cloud.');
  }
  if (status === 401) return new HttpError(401, 'Your Google sign-in expired. Please sign in again.');
  if (reason === 'commentsDisabled') return new HttpError(403, 'Comments are turned off for this video.');
  if (hint === 'thumbnail' && status === 403) return new HttpError(403, 'YouTube only allows custom thumbnails on verified channels. Verify your phone number in YouTube Studio, then try again.');
  if (status === 403) return new HttpError(403, 'Google did not give Creator Desk permission for this. Sign out, sign in again and tick every box on the Google screen.');
  if (status === 404) return new HttpError(404, 'YouTube could not find that. It may have been deleted.');
  if (/^invalid|^bad|^required|^forbidden/i.test(reason) || status === 400) return new HttpError(400, 'YouTube rejected this change: ' + msg);
  return new HttpError(502, 'YouTube error: ' + msg);
}
async function gcall(url, { token, method = 'GET', body, headers = {}, cost = 0, hint = '' } = {}) {
  rollQuota();
  if (cost && quota.used + cost > LIMIT) throw new HttpError(429, 'Today\'s YouTube quota is used up. It resets at midnight Pacific time.');
  const h = { ...headers };
  if (token) h.authorization = 'Bearer ' + token;
  let r;
  try { r = await fetch(url, { method, headers: h, body }); } catch (e) { throw new HttpError(502, 'Could not reach Google. Try again in a moment.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw mapGoogleError(r.status, j, hint);
  if (cost) quota.used += cost;
  return j;
}
function ytUrl(endpoint, params, withKey) {
  const url = new URL('https://www.googleapis.com/youtube/v3/' + endpoint);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') url.searchParams.set(k, v);
  if (withKey) url.searchParams.set('key', KEY);
  return url;
}
// Public data with the API key.
async function yt(endpoint, params, cost) {
  if (!KEY) throw new HttpError(503, 'No YouTube API key yet. Add YOUTUBE_API_KEY on the server (see README).');
  return gcall(ytUrl(endpoint, params, true), { cost });
}
// Private data (or changes) with the signed-in person's token.
const ytAuth = (endpoint, params, cost, token, extra = {}) => gcall(ytUrl(endpoint, params, false), { token, cost, ...extra });

const tokenCache = new Map();
async function accessToken(req, res) {
  const s = getSession(req);
  if (!s) throw new HttpError(401, 'Sign in with Google first.');
  const k = sha(s.rt);
  const hit = tokenCache.get(k);
  if (hit && hit.exp > Date.now() + 60000) return hit.t;
  let r;
  try {
    r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: G_ID, client_secret: G_SECRET, refresh_token: s.rt, grant_type: 'refresh_token' })
    });
  } catch (e) { throw new HttpError(502, 'Could not reach Google. Try again in a moment.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) {
    if (j.error === 'invalid_grant') { dropCookie(req, res, 'cd_session'); tokenCache.delete(k); throw new HttpError(401, 'Your Google sign-in expired. Please sign in again.'); }
    throw new HttpError(502, 'Could not refresh your Google sign-in.');
  }
  tokenCache.set(k, { t: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 });
  return j.access_token;
}

/* ---------- helpers ---------- */
const clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 100);
const isoDate = ms => new Date(ms).toISOString().slice(0, 10);
const VID = /^[\w-]{11}$/;
const STOP = new Set('a an the and or but of to in on at for with from by is are was were be been it its this that these those i you he she we they my your our their me us them how what why when where who which do does did not no yes can will would should could just so very more most less than then there here about into out up down over under again also as if all any each own same too s t don re ve ll d m'.split(' '));

/* ---------- login ---------- */
app.get('/auth/login', (req, res) => {
  if (!OAUTH) return res.redirect('/?login_error=notconfigured');
  const state = crypto.randomBytes(16).toString('hex');
  putCookie(req, res, 'cd_state', state, 600);
  const p = new URLSearchParams({
    client_id: G_ID, redirect_uri: redirectUri(req), response_type: 'code', scope: SCOPES,
    access_type: 'offline', prompt: 'consent', include_granted_scopes: 'true', state
  });
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + p);
});

app.get('/auth/callback', wrap(async (req, res) => {
  const fail = (code, extra = '') => { dropCookie(req, res, 'cd_state'); res.redirect('/?login_error=' + code + extra); };
  if (!OAUTH) return fail('notconfigured');
  if (req.query.error) return fail(req.query.error === 'access_denied' ? 'denied' : 'failed');
  const want = readCookies(req).cd_state;
  if (!want || !req.query.state || String(req.query.state) !== want) return fail('state');
  let r;
  try {
    r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code: String(req.query.code || ''), client_id: G_ID, client_secret: G_SECRET, redirect_uri: redirectUri(req), grant_type: 'authorization_code' })
    });
  } catch (e) { return fail('exchange'); }
  const tok = await r.json().catch(() => ({}));
  if (!r.ok || !tok.id_token) return fail('exchange');
  let claims;
  try { claims = JSON.parse(Buffer.from(tok.id_token.split('.')[1], 'base64url').toString('utf8')); } catch (e) { return fail('exchange'); }
  const email = String(claims.email || '').toLowerCase();
  if (!email || claims.email_verified === false) return fail('exchange');
  if (!ALLOWED.includes(email)) return fail('notallowed', '&email=' + encodeURIComponent(email));
  const scope = String(tok.scope || '');
  if (!scope.includes('youtube.force-ssl')) return fail('scopes');
  if (!tok.refresh_token) return fail('norefresh');
  const session = { email, name: claims.name || email, picture: claims.picture || '', rt: tok.refresh_token, sc: scope, exp: Date.now() + SESSION_DAYS * 864e5 };
  if (tok.access_token) tokenCache.set(sha(session.rt), { t: tok.access_token, exp: Date.now() + (tok.expires_in || 3600) * 1000 });
  dropCookie(req, res, 'cd_state');
  putCookie(req, res, 'cd_session', seal(session), SESSION_DAYS * 86400);
  res.redirect('/');
}));

/* ---------- the page ---------- */
const pageFile = ['index.html', path.join('public', 'index.html')].map(f => path.join(__dirname, f)).find(f => fs.existsSync(f));
app.get(['/', '/index.html'], (req, res, next) => {
  if (!pageFile) return next();
  res.set('Cache-Control', 'no-cache');
  res.sendFile(pageFile);
});

/* ---------- API gate ---------- */
app.use('/api', express.json({ limit: '4mb' }));
app.use('/api', (req, res, next) => {
  if (req.method !== 'GET' && req.get('x-requested-with') !== 'creator-desk') return res.status(403).json({ error: 'Blocked.' });
  if (req.path === '/health' || req.path === '/me') return next();
  if (OAUTH) {
    if (getSession(req)) return next();
    return res.status(401).json({ error: 'Sign in with Google first.' });
  }
  if (ACCESS_CODE) {
    if (sameSecret(req.get('x-access-code') || '', ACCESS_CODE)) return next();
    return res.status(401).json({ error: 'Access code needed.' });
  }
  next();
});
const mode = () => (OAUTH ? 'oauth' : ACCESS_CODE ? 'code' : 'open');
function needSignIn(req) {
  if (!OAUTH) throw new HttpError(400, 'Google sign-in is not set up yet. See the README to switch it on.');
  if (!getSession(req)) throw new HttpError(401, 'Sign in with Google first.');
}

app.get('/api/health', (req, res) => {
  rollQuota();
  res.json({ keyConfigured: !!KEY, quotaUsed: quota.used, quotaLimit: LIMIT, mode: mode(), oauthIssue: OAUTH_ISSUE, redirectUri: redirectUri(req) });
});
app.get('/api/me', (req, res) => {
  const s = getSession(req);
  res.json({ mode: mode(), signedIn: !!s, email: s ? s.email : '', name: s ? s.name : '', picture: s ? s.picture : '', analytics: !!(s && String(s.sc).includes('yt-analytics')) });
});
app.get('/api/ping', (req, res) => res.json({ ok: true }));
app.post('/api/logout', (req, res) => { dropCookie(req, res, 'cd_session'); res.json({ ok: true }); });

/* ---------- keyword ideas: YouTube search suggestions (no quota cost) ---------- */
app.get('/api/suggest', wrap(async (req, res) => {
  const q = clean(req.query.q).toLowerCase();
  if (!q) throw new HttpError(400, 'Type a keyword first.');
  const suggestions = await cached('s:' + q, 24 * 36e5, async () => {
    const variants = [q, 'how to ' + q, 'best ' + q, 'why ' + q, q + ' for', q + ' vs', q + ' a', q + ' s'];
    const lists = await Promise.all(variants.map(async v => {
      try {
        const r = await fetch('https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=' + encodeURIComponent(v));
        const j = await r.json();
        return Array.isArray(j[1]) ? j[1] : [];
      } catch (e) { return []; }
    }));
    const seen = new Set(); const out = [];
    for (const s of lists.flat()) {
      const t = String(s).toLowerCase().trim();
      if (t && !seen.has(t)) { seen.add(t); out.push(t); }
    }
    return out.slice(0, 40);
  });
  res.json({ suggestions });
}));

/* ---------- keyword research ---------- */
app.get('/api/keyword', wrap(async (req, res) => {
  const q = clean(req.query.q);
  if (!q) throw new HttpError(400, 'Type a keyword first.');
  const out = await cached('k:' + q.toLowerCase(), 12 * 36e5, async () => {
    const s = await yt('search', { part: 'snippet', q, type: 'video', maxResults: '10', order: 'relevance' }, 100);
    const ids = (s.items || []).map(i => i.id && i.id.videoId).filter(Boolean);
    if (!ids.length) return { results: [], summary: null, topTags: [] };
    const v = await yt('videos', { part: 'snippet,statistics', id: ids.join(',') }, 1);
    const chIds = [...new Set(v.items.map(i => i.snippet.channelId))];
    const c = await yt('channels', { part: 'statistics', id: chIds.join(',') }, 1);
    const subs = {};
    for (const ch of c.items || []) subs[ch.id] = ch.statistics.hiddenSubscriberCount ? null : Number(ch.statistics.subscriberCount);
    const byId = Object.fromEntries(v.items.map(i => [i.id, i]));
    const now = Date.now();
    const results = ids.map(id => byId[id]).filter(Boolean).map(i => {
      const views = Number(i.statistics.viewCount || 0);
      const sc = subs[i.snippet.channelId];
      return {
        id: i.id, title: i.snippet.title, channel: i.snippet.channelTitle,
        subs: sc === undefined ? null : sc, views,
        ageDays: Math.max(1, Math.round((now - Date.parse(i.snippet.publishedAt)) / 864e5)),
        beatChannel: sc != null && views > sc
      };
    });
    const tagCount = {};
    for (const i of v.items) for (const t of (i.snippet.tags || [])) {
      const k = t.toLowerCase().trim();
      if (k) tagCount[k] = (tagCount[k] || 0) + 1;
    }
    const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([tag, count]) => ({ tag, count }));
    const n = results.length;
    const sorted = results.map(r => r.views).sort((a, b) => a - b);
    const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
    const avg = results.reduce((a, r) => a + r.views, 0) / n;
    const beat = results.filter(r => r.beatChannel).length;
    const small = results.filter(r => r.subs != null && r.subs < 10000).length;
    const score = Math.round(100 * (0.6 * beat / n + 0.4 * small / n));
    const label = score >= 60 ? 'Good chance for newer channels' : score >= 30 ? 'Competitive but possible' : 'Dominated by big channels';
    return { results, topTags, summary: { avgViews: Math.round(avg), medianViews: Math.round(median), beatChannel: beat, smallChannels: small, total: n, score, label } };
  });
  res.json(out);
}));

/* ---------- channel numbers (public or your own) ---------- */
function parseChannelInput(raw) {
  const s = clean(raw);
  if (!s) throw new HttpError(400, 'Enter a channel handle or link.');
  let m = s.match(/youtube\.com\/channel\/(UC[\w-]{22})/i);
  if (m) return { id: m[1] };
  m = s.match(/youtube\.com\/(@[\w.\-]+)/i);
  if (m) return { handle: m[1] };
  if (/^UC[\w-]{22}$/.test(s)) return { id: s };
  if (s.startsWith('@')) return { handle: s };
  return { name: s };
}

async function shapeChannel(ch, tok) {
  const call = (e, p, c) => (tok ? ytAuth(e, p, c, tok) : yt(e, p, c));
  const uploads = ch.contentDetails && ch.contentDetails.relatedPlaylists && ch.contentDetails.relatedPlaylists.uploads;
  let videos = [];
  if (uploads) {
    const pl = await call('playlistItems', { part: 'contentDetails', playlistId: uploads, maxResults: '50' }, 1);
    const ids = (pl.items || []).map(i => i.contentDetails.videoId);
    if (ids.length) {
      const v = await call('videos', { part: 'snippet,statistics,status', id: ids.join(',') }, 1);
      const byId = Object.fromEntries((v.items || []).map(i => [i.id, i]));
      videos = ids.map(id => byId[id]).filter(Boolean).map(i => ({
        id: i.id, title: i.snippet.title, publishedAt: i.snippet.publishedAt, tags: i.snippet.tags || [],
        privacy: (i.status && i.status.privacyStatus) || 'public',
        views: Number(i.statistics.viewCount || 0),
        likes: Number(i.statistics.likeCount || 0),
        comments: Number(i.statistics.commentCount || 0)
      }));
    }
  }
  videos = videos.filter(v => v.privacy === 'public');
  const recent = videos.slice(0, 10);
  const avgViews = recent.length ? recent.reduce((a, x) => a + x.views, 0) / recent.length : 0;
  let uploadsPerWeek = 0;
  if (recent.length >= 2) {
    const spanDays = (Date.parse(recent[0].publishedAt) - Date.parse(recent[recent.length - 1].publishedAt)) / 864e5;
    uploadsPerWeek = spanDays > 0 ? (recent.length - 1) / (spanDays / 7) : 0;
  }
  const totalViews = recent.reduce((a, x) => a + x.views, 0);
  const totalEng = recent.reduce((a, x) => a + x.likes + x.comments, 0);
  const st = ch.statistics || {};
  return {
    channel: {
      id: ch.id, title: ch.snippet.title, handle: ch.snippet.customUrl || '',
      subs: st.hiddenSubscriberCount ? null : Number(st.subscriberCount || 0),
      views: Number(st.viewCount || 0), videoCount: Number(st.videoCount || 0)
    },
    videos,
    avgViews: Math.round(avgViews),
    uploadsPerWeek: Math.round(uploadsPerWeek * 10) / 10,
    engagement: totalViews ? totalEng / totalViews : 0
  };
}
async function loadChannel(inp) {
  const part = 'snippet,statistics,contentDetails';
  let r;
  if (inp.id) r = await yt('channels', { part, id: inp.id }, 1);
  else if (inp.handle) r = await yt('channels', { part, forHandle: inp.handle }, 1);
  else {
    r = await yt('channels', { part, forHandle: '@' + inp.name.replace(/\s+/g, '') }, 1);
    if (!r.items || !r.items.length) {
      const sr = await yt('search', { part: 'snippet', q: inp.name, type: 'channel', maxResults: '1' }, 100);
      const first = sr.items && sr.items[0];
      const cid = first && ((first.id && first.id.channelId) || (first.snippet && first.snippet.channelId));
      if (cid) r = await yt('channels', { part, id: cid }, 1);
    }
  }
  if (!r.items || !r.items.length) throw new HttpError(404, 'Channel not found. Try the @handle shown on the channel page.');
  return shapeChannel(r.items[0]);
}
app.get('/api/channel', wrap(async (req, res) => {
  const inp = parseChannelInput(req.query.q);
  res.json(await cached('c:' + JSON.stringify(inp).toLowerCase(), 36e5, () => loadChannel(inp)));
}));

/* ---------- niche rivals ---------- */
function nicheTerms(videos) {
  const words = t => (String(t).toLowerCase().match(/[a-z0-9][a-z0-9'+#.-]*/g) || []).map(w => w.replace(/^[-.']+|[-.']+$/g, '')).filter(Boolean);
  const edge = w => STOP.has(w) || /^\d+$/.test(w) || w.length < 3;
  const score = new Map();
  const add = (phrase, pts) => score.set(phrase, (score.get(phrase) || 0) + pts);
  for (const v of videos) {
    for (const t of (v.tags || [])) {
      const w = words(t);
      if (w.length && w.length <= 4 && !edge(w[0]) && !edge(w[w.length - 1])) add(w.join(' '), w.length > 1 ? 3 : 1.5);
    }
    const w = words(v.title);
    for (let n = 2; n <= 3; n++) for (let i = 0; i + n <= w.length; i++) {
      const g = w.slice(i, i + n);
      if (!edge(g[0]) && !edge(g[g.length - 1])) add(g.join(' '), n === 2 ? 1 : 1.2);
    }
    for (const x of w) if (!edge(x)) add(x, 0.5);
  }
  const ranked = [...score.entries()].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).map(e => e[0]);
  const picked = [];
  for (const p of ranked) {
    if (picked.some(q => q.includes(p) || p.includes(q))) continue;
    picked.push(p);
    if (picked.length === 3) break;
  }
  return picked;
}

async function findRivals(terms, own) {
  const found = new Map();
  for (const term of terms) {
    const s = await yt('search', { part: 'snippet', q: term, type: 'video', maxResults: '25', order: 'relevance' }, 100);
    for (const it of s.items || []) {
      const cid = it.snippet && it.snippet.channelId;
      if (!cid || (own && cid === own.id)) continue;
      const e = found.get(cid) || { terms: new Set(), vids: 0 };
      e.terms.add(term); e.vids++;
      found.set(cid, e);
    }
  }
  const ids = [...found.keys()];
  const chans = [];
  for (let i = 0; i < ids.length; i += 50) {
    const r = await yt('channels', { part: 'snippet,statistics', id: ids.slice(i, i + 50).join(',') }, 1);
    chans.push(...(r.items || []));
  }
  const ownSubs = own && own.subs;
  const lo = ownSubs ? Math.max(100, ownSubs * 0.15) : 500;
  const hi = ownSubs ? Math.max(ownSubs * 12, 20000) : 2e6;
  const list = chans.filter(c => !c.statistics.hiddenSubscriberCount).map(c => {
    const e = found.get(c.id), subs = Number(c.statistics.subscriberCount || 0), vc = Number(c.statistics.videoCount || 0), views = Number(c.statistics.viewCount || 0);
    return {
      id: c.id, title: c.snippet.title, handle: c.snippet.customUrl || '', thumb: (c.snippet.thumbnails && c.snippet.thumbnails.default && c.snippet.thumbnails.default.url) || '',
      subs, videos: vc, views, avgLifetimeViews: vc ? Math.round(views / vc) : 0, matches: [...e.terms], hits: e.vids
    };
  }).filter(c => c.subs >= lo && c.subs <= hi);
  list.sort((a, b) => b.matches.length - a.matches.length || b.hits - a.hits ||
    (ownSubs ? Math.abs(Math.log(a.subs / ownSubs)) - Math.abs(Math.log(b.subs / ownSubs)) : b.subs - a.subs));
  return list.slice(0, 12);
}

app.get('/api/niche', wrap(async (req, res) => {
  let terms = String(req.query.q || '').split(',').map(clean).filter(Boolean).slice(0, 3);
  let own = null;
  const s = getSession(req);
  if (s) {
    const tok = await accessToken(req, res);
    const mine = await cached('mine:' + sha(s.rt), 10 * 6e4, async () => {
      const r = await ytAuth('channels', { part: 'snippet,statistics,contentDetails', mine: 'true' }, 1, tok);
      return r.items && r.items[0] ? shapeChannel(r.items[0], tok) : null;
    });
    if (mine) {
      own = { id: mine.channel.id, subs: mine.channel.subs };
      if (!terms.length) terms = nicheTerms(mine.videos);
    }
  }
  if (!terms.length) throw new HttpError(400, 'Enter one to three keywords that describe your niche, for example: "budget travel, backpacking".');
  const key = 'n:' + terms.join('|').toLowerCase() + ':' + (own ? own.id : '-');
  const channels = await cached(key, 24 * 36e5, () => findRivals(terms, own));
  res.json({ terms, own, channels });
}));

/* ================= signed-in features ================= */
async function myChannelItem(req, res) {
  const tok = await accessToken(req, res);
  const s = getSession(req);
  const item = await cached('mi:' + sha(s.rt), 30 * 6e4, async () => {
    const r = await ytAuth('channels', { part: 'snippet,statistics,contentDetails', mine: 'true' }, 1, tok);
    if (!r.items || !r.items.length) throw new HttpError(404, 'No YouTube channel found for this Google account. Sign in with the account that owns your channel.');
    return r.items[0];
  });
  return { tok, item, s };
}

app.get('/api/my/channel', wrap(async (req, res) => {
  needSignIn(req);
  const { tok, item } = await myChannelItem(req, res);
  const fresh = await ytAuth('channels', { part: 'snippet,statistics,contentDetails', id: item.id }, 1, tok);
  res.json(await shapeChannel((fresh.items && fresh.items[0]) || item, tok));
}));

app.get('/api/my/videos', wrap(async (req, res) => {
  needSignIn(req);
  const { tok, item } = await myChannelItem(req, res);
  const uploads = item.contentDetails.relatedPlaylists.uploads;
  const pl = await ytAuth('playlistItems', { part: 'contentDetails', playlistId: uploads, maxResults: '25', pageToken: String(req.query.pageToken || '') }, 1, tok);
  const ids = (pl.items || []).map(i => i.contentDetails.videoId);
  let videos = [];
  if (ids.length) {
    const v = await ytAuth('videos', { part: 'snippet,statistics,status', id: ids.join(',') }, 1, tok);
    const byId = Object.fromEntries((v.items || []).map(i => [i.id, i]));
    videos = ids.map(id => byId[id]).filter(Boolean).map(i => ({
      id: i.id, title: i.snippet.title, description: i.snippet.description || '', tags: i.snippet.tags || [],
      categoryId: i.snippet.categoryId, publishedAt: i.snippet.publishedAt, privacy: (i.status && i.status.privacyStatus) || 'public',
      views: Number(i.statistics.viewCount || 0), likes: Number(i.statistics.likeCount || 0), comments: Number(i.statistics.commentCount || 0),
      thumb: (i.snippet.thumbnails && ((i.snippet.thumbnails.medium || i.snippet.thumbnails.default) || {}).url) || ''
    }));
  }
  res.json({ videos, next: pl.nextPageToken || null });
}));

app.post('/api/my/video/update', wrap(async (req, res) => {
  needSignIn(req);
  const b = req.body || {};
  const id = String(b.id || '');
  if (!VID.test(id)) throw new HttpError(400, 'Pick a video first.');
  const title = String(b.title || '').trim();
  const description = String(b.description == null ? '' : b.description);
  const tags = Array.isArray(b.tags) ? b.tags.map(t => String(t).trim()).filter(Boolean) : [];
  if (!title) throw new HttpError(400, 'The title cannot be empty.');
  if (title.length > 100) throw new HttpError(400, 'The title is over 100 characters.');
  if (/[<>]/.test(title) || /[<>]/.test(description) || tags.some(t => /[<>]/.test(t))) throw new HttpError(400, 'YouTube does not allow the characters < and > in titles, descriptions or tags.');
  if (Buffer.byteLength(description, 'utf8') > 5000) throw new HttpError(400, 'The description is over 5,000 characters.');
  if (tags.join(',').length > 600) throw new HttpError(400, 'The tags are too long. YouTube allows about 500 characters in total.');
  const { tok } = await myChannelItem(req, res);
  const cur = await ytAuth('videos', { part: 'snippet', id }, 1, tok);
  const sn = cur.items && cur.items[0] && cur.items[0].snippet;
  if (!sn) throw new HttpError(404, 'YouTube could not find that video. You can only edit videos on your own channel.');
  const snippet = { title, description, tags, categoryId: sn.categoryId };
  if (sn.defaultLanguage) snippet.defaultLanguage = sn.defaultLanguage;
  const out = await gcall(ytUrl('videos', { part: 'snippet' }, false), {
    token: tok, method: 'PUT', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id, snippet }), cost: 50
  });
  res.json({ ok: true, id, title: out.snippet ? out.snippet.title : title, description, tags });
}));

app.post('/api/my/video/thumbnail', wrap(async (req, res) => {
  needSignIn(req);
  const b = req.body || {};
  const id = String(b.id || '');
  if (!VID.test(id)) throw new HttpError(400, 'Pick a video first.');
  const m = String(b.image || '').match(/^data:(image\/(?:png|jpeg|gif));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) throw new HttpError(400, 'Use a PNG, JPG or GIF image.');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 2 * 1024 * 1024) throw new HttpError(400, 'The image is over 2 MB. YouTube does not accept thumbnails that big.');
  const magic = buf.subarray(0, 4).toString('hex');
  const okMagic = (m[1] === 'image/png' && magic === '89504e47') || (m[1] === 'image/jpeg' && magic.startsWith('ffd8ff')) || (m[1] === 'image/gif' && magic.startsWith('47494638'));
  if (!okMagic) throw new HttpError(400, 'That file is not a real ' + m[1].replace('image/', '').toUpperCase() + ' image.');
  const { tok } = await myChannelItem(req, res);
  await gcall('https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=' + id + '&uploadType=media', {
    token: tok, method: 'POST', headers: { 'content-type': m[1] }, body: buf, cost: 50, hint: 'thumbnail'
  });
  res.json({ ok: true, id });
}));

app.get('/api/my/comments', wrap(async (req, res) => {
  needSignIn(req);
  const { tok, item } = await myChannelItem(req, res);
  const r = await ytAuth('commentThreads', {
    part: 'snippet', allThreadsRelatedToChannelId: item.id, maxResults: '25', order: 'time', textFormat: 'plainText', pageToken: String(req.query.pageToken || '')
  }, 1, tok);
  const comments = (r.items || []).map(t => {
    const c = (t.snippet && t.snippet.topLevelComment && t.snippet.topLevelComment.snippet) || {};
    return {
      id: t.id, videoId: t.snippet.videoId || c.videoId || '', author: c.authorDisplayName || 'Someone', text: c.textDisplay || c.textOriginal || '',
      likes: Number(c.likeCount || 0), replies: Number(t.snippet.totalReplyCount || 0), publishedAt: c.publishedAt || '',
      mine: !!(c.authorChannelId && c.authorChannelId.value === item.id), canReply: t.snippet.canReply !== false
    };
  });
  res.json({ comments, next: r.nextPageToken || null });
}));

app.post('/api/my/comment/reply', wrap(async (req, res) => {
  needSignIn(req);
  const b = req.body || {};
  const parentId = String(b.parentId || '');
  const text = String(b.text || '').trim();
  if (!/^[\w.-]{10,80}$/.test(parentId)) throw new HttpError(400, 'Pick a comment to reply to.');
  if (!text) throw new HttpError(400, 'Write a reply first.');
  if (text.length > 10000) throw new HttpError(400, 'The reply is too long.');
  const { tok } = await myChannelItem(req, res);
  await gcall(ytUrl('comments', { part: 'snippet' }, false), {
    token: tok, method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ snippet: { parentId, textOriginal: text } }), cost: 50
  });
  res.json({ ok: true });
}));

/* ---------- your analytics ---------- */
async function report(tok, q) {
  const u = new URL('https://youtubeanalytics.googleapis.com/v2/reports');
  u.searchParams.set('ids', 'channel==MINE');
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
  const j = await gcall(u, { token: tok, hint: 'analytics' });
  const cols = (j.columnHeaders || []).map(c => c.name);
  return (j.rows || []).map(r => Object.fromEntries(cols.map((c, i) => [c, r[i]])));
}
app.get('/api/my/analytics', wrap(async (req, res) => {
  needSignIn(req);
  const days = Math.min(Math.max(Number(req.query.days) || 90, 28), 365);
  const { tok, s } = await myChannelItem(req, res);
  const out = await cached('an:' + sha(s.rt) + ':' + days, 30 * 6e4, async () => {
    const end = isoDate(Date.now() - 864e5), start = isoDate(Date.now() - days * 864e5), start28 = isoDate(Date.now() - 28 * 864e5);
    const [daily, top, traffic, ctr] = await Promise.allSettled([
      report(tok, { startDate: start, endDate: end, dimensions: 'day', sort: 'day', metrics: 'views,estimatedMinutesWatched,averageViewDuration,subscribersGained,subscribersLost,likes,comments' }),
      report(tok, { startDate: start28, endDate: end, dimensions: 'video', sort: '-views', maxResults: '10', metrics: 'views,estimatedMinutesWatched,averageViewPercentage,subscribersGained' }),
      report(tok, { startDate: start28, endDate: end, dimensions: 'insightTrafficSourceType', sort: '-views', metrics: 'views,estimatedMinutesWatched' }),
      report(tok, { startDate: start28, endDate: end, metrics: 'impressions,impressionsClickThroughRate' })
    ]);
    if (daily.status === 'rejected') throw daily.reason;
    let topVideos = top.status === 'fulfilled' ? top.value : [];
    if (topVideos.length) {
      try {
        const v = await ytAuth('videos', { part: 'snippet', id: topVideos.map(x => x.video).join(',') }, 1, tok);
        const t = Object.fromEntries((v.items || []).map(i => [i.id, i.snippet.title]));
        topVideos = topVideos.map(x => ({ ...x, title: t[x.video] || x.video }));
      } catch (e) { /* titles are optional */ }
    }
    const c = ctr.status === 'fulfilled' && ctr.value[0] ? ctr.value[0] : null;
    return {
      daily: daily.value, topVideos, traffic: traffic.status === 'fulfilled' ? traffic.value : [],
      ctr: c && c.impressions ? { impressions: c.impressions, rate: c.impressionsClickThroughRate } : null,
      range: { start, end }
    };
  });
  res.json(out);
}));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'That image or text is too large.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Bad request.' });
  const status = err.status || 500;
  if (!err.status) console.error(err);
  res.status(status).json({ error: err.status ? err.message : 'Something went wrong on the server.' });
});

module.exports = app;
module.exports._test = { nicheTerms, seal, unseal };
if (require.main === module) {
  app.listen(PORT, () => {
    console.log('Creator Desk is running at http://localhost:' + PORT);
    if (!KEY) console.log('Note: YOUTUBE_API_KEY is not set, so live YouTube data is off.');
    if (OAUTH_ISSUE) console.log('Google sign-in is not ready: ' + OAUTH_ISSUE);
    else if (OAUTH && !ALLOWED.length) console.log('Note: ALLOWED_EMAILS is empty, so nobody can sign in yet.');
  });
}

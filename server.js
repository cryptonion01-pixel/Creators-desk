// Creator Desk server.
// It keeps your YouTube API key private, talks to YouTube for you,
// and remembers recent answers so you spend as little daily quota as possible.

const express = require('express');
const path = require('path');

const KEY = process.env.YOUTUBE_API_KEY || '';
const PORT = process.env.PORT || 3000;
const LIMIT = Number(process.env.DAILY_QUOTA || 10000);
const ACCESS_CODE = process.env.ACCESS_CODE || '';

const app = express();
app.disable('x-powered-by');
const fs = require('fs');
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));
// Works whether index.html sits in a "public" folder or right next to this file.
const rootIndex = path.join(__dirname, 'index.html');
app.get('/', (req, res, next) => {
  if (fs.existsSync(path.join(publicDir, 'index.html'))) return next();
  if (fs.existsSync(rootIndex)) return res.sendFile(rootIndex);
  next();
});

/* ---------- quota counter (YouTube resets at midnight Pacific time) ---------- */
const pacificDay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
let quota = { day: pacificDay(), used: 0 };
function rollQuota() {
  const d = pacificDay();
  if (quota.day !== d) quota = { day: d, used: 0 };
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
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

/* ---------- YouTube Data API call ---------- */
async function yt(endpoint, params, cost) {
  if (!KEY) throw new HttpError(503, 'No YouTube API key yet. Add YOUTUBE_API_KEY on the server (see README).');
  rollQuota();
  if (quota.used + cost > LIMIT) throw new HttpError(429, 'Today\'s YouTube quota is used up. It resets at midnight Pacific time.');
  const url = new URL('https://www.googleapis.com/youtube/v3/' + endpoint);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('key', KEY);
  let r;
  try { r = await fetch(url); } catch (e) { throw new HttpError(502, 'Could not reach YouTube. Try again in a moment.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = j.error || {};
    const reason = err.errors && err.errors[0] && err.errors[0].reason;
    if (reason === 'quotaExceeded') { quota.used = LIMIT; throw new HttpError(429, 'YouTube says today\'s quota is used up. It resets at midnight Pacific time.'); }
    if (reason === 'keyInvalid' || reason === 'API_KEY_INVALID') throw new HttpError(503, 'The YouTube API key is not valid. Check it in Google Cloud.');
    if (reason === 'accessNotConfigured' || reason === 'forbidden') throw new HttpError(503, 'YouTube Data API v3 is not switched on for this key. Enable it in Google Cloud.');
    throw new HttpError(502, 'YouTube error: ' + (err.message || r.status));
  }
  quota.used += cost;
  return j;
}

const clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 100);

/* ---------- optional access code, so strangers cannot spend your quota ---------- */
app.use('/api', (req, res, next) => {
  if (!ACCESS_CODE || req.path === '/health') return next();
  if (req.get('x-access-code') === ACCESS_CODE) return next();
  res.status(401).json({ error: 'Access code needed.' });
});

app.get('/api/health', (req, res) => {
  rollQuota();
  res.json({ keyConfigured: !!KEY, quotaUsed: quota.used, quotaLimit: LIMIT, needsCode: !!ACCESS_CODE });
});

/* ---------- keyword ideas: YouTube search suggestions (no quota cost) ---------- */
app.get('/api/suggest', async (req, res, next) => {
  try {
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
  } catch (e) { next(e); }
});

/* ---------- keyword research: who ranks, how big they are, what tags they use ---------- */
app.get('/api/keyword', async (req, res, next) => {
  try {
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
      const viewsSorted = results.map(r => r.views).sort((a, b) => a - b);
      const median = n % 2 ? viewsSorted[(n - 1) / 2] : (viewsSorted[n / 2 - 1] + viewsSorted[n / 2]) / 2;
      const avg = results.reduce((a, r) => a + r.views, 0) / n;
      const beat = results.filter(r => r.beatChannel).length;
      const small = results.filter(r => r.subs != null && r.subs < 10000).length;
      const score = Math.round(100 * (0.6 * beat / n + 0.4 * small / n));
      const label = score >= 60 ? 'Good chance for newer channels' : score >= 30 ? 'Competitive but possible' : 'Dominated by big channels';
      return { results, topTags, summary: { avgViews: Math.round(avg), medianViews: Math.round(median), beatChannel: beat, smallChannels: small, total: n, score, label } };
    });
    res.json(out);
  } catch (e) { next(e); }
});

/* ---------- channel lookup: public numbers plus recent videos ---------- */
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
  const ch = r.items[0];
  const uploads = ch.contentDetails && ch.contentDetails.relatedPlaylists && ch.contentDetails.relatedPlaylists.uploads;
  let videos = [];
  if (uploads) {
    const pl = await yt('playlistItems', { part: 'contentDetails', playlistId: uploads, maxResults: '15' }, 1);
    const ids = (pl.items || []).map(i => i.contentDetails.videoId);
    if (ids.length) {
      const v = await yt('videos', { part: 'snippet,statistics', id: ids.join(',') }, 1);
      const byId = Object.fromEntries((v.items || []).map(i => [i.id, i]));
      videos = ids.map(id => byId[id]).filter(Boolean).map(i => ({
        id: i.id, title: i.snippet.title, publishedAt: i.snippet.publishedAt,
        views: Number(i.statistics.viewCount || 0),
        likes: Number(i.statistics.likeCount || 0),
        comments: Number(i.statistics.commentCount || 0)
      }));
    }
  }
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

app.get('/api/channel', async (req, res, next) => {
  try {
    const inp = parseChannelInput(req.query.q);
    res.json(await cached('c:' + JSON.stringify(inp).toLowerCase(), 36e5, () => loadChannel(inp)));
  } catch (e) { next(e); }
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong on the server.' });
});

module.exports = app;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log('Creator Desk is running at http://localhost:' + PORT);
    if (!KEY) console.log('Note: YOUTUBE_API_KEY is not set, so live YouTube data is off.');
  });
}

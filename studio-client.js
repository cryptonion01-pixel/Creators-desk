/* Creator Desk: Niche, Ideas, Studio, Thumbnails, Planner and Assistant.
   Loaded after the main page script. Uses its helpers ($, $$, esc, api, go, TABS, store) and styles. */
(function () {
  'use strict';
  const NEW_TABS = ['niche', 'ideas', 'studio', 'thumbs', 'planner', 'assistant'];
  const FORMATS = { long: 'Long-form', short: 'Short', documentary: 'Documentary', story: 'Storytelling', tutorial: 'Tutorial', explainer: 'Explainer', commentary: 'Commentary', entertainment: 'Entertainment' };
  const opt = (map, sel) => Object.keys(map).map(k => '<option value="' + esc(k) + '"' + (k === sel ? ' selected' : '') + '>' + esc(map[k]) + '</option>').join('');
  const S = { status: null, profile: null, eff: null, ideas: [], ideaFilter: 'new', projects: [], p: null, sub: 'research', concepts: [], images: [], plan: [], stages: [], comps: [], chat: [], gaps: null, tpProject: '' };
  const V = id => document.getElementById('v-' + id);
  const wc = s => (String(s || '').trim().match(/\S+/g) || []).length;
  const fmtSec = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  const badge = (t, c) => '<span class="tag ' + (c || 'plain') + '">' + esc(t) + '</span>';
  const conf = c => badge(c + ' confidence', c === 'high' ? 'pos' : c === 'medium' ? '' : 'warn');
  const note = t => '<p class="lnote">' + esc(t) + '</p>';
  const list = (a, tag) => (a && a.length ? '<ul style="margin:6px 0 0 18px;padding:0">' + a.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '');
  const copy = async (t, btn) => { try { await navigator.clipboard.writeText(t); if (btn) { const o = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => (btn.textContent = o), 1200); } } catch (e) { prompt('Copy this text:', t); } };
  const download = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  const setMsg = (sel, t, bad) => (typeof sel === 'string' ? $$(sel) : [sel]).forEach(el => { if (el) { el.textContent = t; el.style.color = bad ? 'var(--neg)' : ''; } });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const wait = async (btn, msgSel, label, fn) => {
    const old = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = label; }
    setMsg(msgSel, '');
    try { return await fn(); } catch (e) { setMsg(msgSel, e.message, true); return null; } finally { if (btn) { btn.disabled = false; btn.textContent = old; } }
  };
  // The free AI plan allows a few requests a minute. Wait once and retry before giving up.
  const apiRetry = async (path, o) => { try { return await api(path, o); } catch (e) { if (/minute/i.test(e.message)) { await sleep(25000); return api(path, o); } throw e; } };

  /* ---------- styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .sbanner{border-color:var(--warn)!important;color:var(--warn);font-size:.9rem}
  .sub{color:var(--muted);font-size:.88rem}
  .kv{display:grid;gap:4px;margin-top:10px}.kv b{font:600 11px var(--body);letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
  .stack{display:flex;flex-direction:column;gap:12px}
  .rowb{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .board{display:flex;gap:12px;overflow-x:auto;padding-bottom:8px}.col{flex:0 0 230px;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px}
  .pcard{background:var(--panel2);border:1px solid var(--line);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:6px;font-size:.9rem}
  .pcard select,.pcard input{min-height:34px;font-size:14px;padding:5px 8px}
  .timg{width:100%;border-radius:8px;border:1px solid var(--line);display:block;aspect-ratio:16/9;object-fit:cover;background:var(--panel2)}
  .chat{display:flex;flex-direction:column;gap:10px;min-height:120px}.bub{padding:10px 13px;border-radius:12px;max-width:92%;white-space:pre-wrap;line-height:1.45}
  .bub.u{align-self:flex-end;background:var(--panel2)}.bub.a{align-self:flex-start;border:1px solid var(--line)}
  details.card>summary{cursor:pointer;font-weight:600;list-style:none}details.card>summary::-webkit-details-marker{display:none}
  .scene textarea{min-height:64px;font-size:14px}.scene label{margin-top:8px}.g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px}
  .tabs2{position:sticky;top:0;z-index:2}
  `;
  document.head.appendChild(css);

  /* ---------- navigation ---------- */
  const IC = {
    niche: '<path d="M12 3a6 6 0 0 0-3 11.2V17h6v-2.8A6 6 0 0 0 12 3zM9.5 20h5"/>',
    ideas: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    studio: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h6"/>',
    thumbs: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',
    planner: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    assistant: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'
  };
  const LBL = { niche: 'Niche', ideas: 'Ideas', studio: 'Video Studio', thumbs: 'Thumbnails', planner: 'Planner', assistant: 'Assistant' };
  const navBtn = t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sitem'; b.dataset.tab = t; b.title = LBL[t]; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[t] + '</svg><span class="sl">' + LBL[t] + '</span>'; b.addEventListener('click', () => { if (location.hash.slice(1) === t) go(t); else location.hash = t; }); return b; };
  const grp = t => { const d = document.createElement('div'); d.className = 'sgroup'; d.textContent = t; return d; };
  (function nav() {
    const nv = document.querySelector('.snav'); if (!nv) return;
    const home = nv.querySelector('[data-tab="home"]');
    home.after(navBtn('niche'), navBtn('assistant'));
    const work = [...nv.querySelectorAll('.sgroup')].find(g => g.textContent.trim() === 'Work');
    const g = grp('Produce'); work.before(g); g.after(navBtn('ideas'), navBtn('studio'), navBtn('thumbs'));
    nv.querySelector('[data-tab="manage"]').after(navBtn('planner'));
    NEW_TABS.forEach(t => { if (!TABS.includes(t)) TABS.push(t); });
    const host = document.getElementById('v-settings').parentNode;
    NEW_TABS.forEach(t => { const m = document.createElement('main'); m.className = 'view'; m.id = 'v-' + t; m.hidden = true; host.appendChild(m); });
  })();

  const BANNER = '<div class="card sbanner" hidden></div>';
  const head = (t, d) => '<div><h2 class="h2">' + t + '</h2><p class="lead">' + d + '</p></div>';
  function paintBanner() {
    const s = S.status; if (!s) return;
    const bad = !s.database.persistent ? s.database.note : (!s.ai.configured ? 'AI is off. Add GEMINI_API_KEY on the server.' : '');
    document.querySelectorAll('.sbanner').forEach(b => { b.hidden = !bad; b.textContent = bad; });
  }
  async function loadStatus() { try { S.status = await api('/api/studio/status'); paintBanner(); } catch (e) { /* shown elsewhere */ } return S.status; }

  /* ---------- NICHE ---------- */
  V('niche').innerHTML = BANNER + head('Channel profile', 'What your channel is about, learned from your real videos. Every idea, script and plan uses it. You can correct anything.') +
    '<section class="card" id="nProf"></section><section class="card" id="nEdit"></section><section class="card" id="nComp"></section>';
  async function loadProfile() {
    try { const r = await api('/api/profile'); S.profile = r.profile; S.eff = r.effective; } catch (e) { setMsg('#nMsg', e.message, true); }
    paintProfile(); loadComps();
  }
  function paintProfile() {
    const p = S.profile, a = (p && p.ai) || {}, e = S.eff;
    const signed = typeof signedIn === 'function' && signedIn();
    let h = '<p class="eyebrow">Analysis</p>';
    if (!p || !a.niche) {
      h += '<p class="empty">No profile yet.</p>' + (signed ? '' : '<label>Channel name</label><input type="text" id="nName" placeholder="Your channel"><label>Paste 10 to 40 of your video titles, one per line</label><textarea id="nTitles" rows="6"></textarea><label>What the channel is about (optional)</label><input type="text" id="nAbout">');
    } else {
      h += '<div class="rowb">' + conf(a.confidence || 'low') + badge('source: ' + (p.source === 'youtube' ? 'your YouTube videos' : 'titles you pasted')) + (p.analysedAt ? '<span class="sub">analysed ' + esc(fdate(p.analysedAt)) + '</span>' : '') + '</div>' +
        '<div class="kv"><b>Niche</b><div>' + esc(e.niche) + '</div></div>' +
        '<div class="kv"><b>Sub-niches</b><div>' + (a.subNiches || []).map(s => '<div>' + esc(s.name) + '<span class="sub"> · ' + esc((s.evidence || []).join(' | ')) + '</span></div>').join('') + '</div></div>' +
        '<div class="kv"><b>Audience (inferred)</b><div>' + esc(e.audience) + '</div></div>' +
        '<div class="kv"><b>Recurring themes</b><div>' + esc((e.themes || []).join(', ')) + '</div></div>' +
        '<div class="kv"><b>Formats that appear</b>' + list((a.formats || []).map(f => f.name + (f.evidence && f.evidence[0] ? ' (e.g. ' + f.evidence[0] + ')' : ''))) + '</div>' +
        '<div class="kv"><b>Strengths</b>' + list((a.strengths || []).map(f => f.point)) + '</div>' +
        '<div class="kv"><b>Growth directions</b>' + (a.opportunities || []).map(o => '<div>' + esc(o.direction) + ' <span class="sub">' + esc(o.why) + '</span> <button class="chip" data-focus="' + esc(o.direction) + '" type="button">Find ideas</button></div>').join('') + '</div>' +
        (p.snapshot && p.snapshot.stats ? '<div class="kv"><b>Calculated from your videos</b><div class="sub">' + p.snapshot.stats.videosAnalysed + ' videos · median ' + fmt(p.snapshot.stats.medianViews) + ' views' + (p.snapshot.stats.medianShortViews != null ? ' · Shorts median ' + fmt(p.snapshot.stats.medianShortViews) : '') + (p.snapshot.stats.medianLongViews != null ? ' · long-form median ' + fmt(p.snapshot.stats.medianLongViews) : '') + '</div></div>' : '') +
        '<div class="kv"><b>Why this confidence</b><div class="sub">' + esc(a.confidenceWhy || '') + '</div>' + list(a.caveats) + '</div>';
    }
    h += '<div class="row" style="margin-top:14px"><button class="btn" id="nGo" type="button">' + (a.niche ? 'Re-analyse my channel' : (signed ? 'Analyse my channel' : 'Analyse these titles')) + '</button></div><p class="msg" id="nMsg"></p>';
    $('#nProf').innerHTML = h;
    $('#nGo').onclick = ev => wait(ev.target, '#nMsg', 'Reading your videos…', async () => {
      const body = signed ? {} : { manual: { name: ($('#nName') || {}).value, titles: ($('#nTitles') || {}).value, about: ($('#nAbout') || {}).value } };
      const r = await api('/api/profile/analyze', { method: 'POST', body }); S.profile = r.profile; S.eff = r.effective; paintProfile();
    });
    $$('#nProf [data-focus]').forEach(b => b.onclick = () => { S.ideaFocus = b.dataset.focus; location.hash = 'ideas'; });
    const u = (p && p.user) || {};
    $('#nEdit').innerHTML = '<p class="eyebrow">Your corrections</p><p class="sub">Whatever you set here overrides the AI\'s reading. Leave a field empty to keep the AI\'s version.</p>' +
      '<label>Niche</label><input type="text" id="eNiche" value="' + esc(u.niche || '') + '" placeholder="' + esc((a.niche) || 'For example: Bible storytelling') + '">' +
      '<label>Sub-niches (comma separated)</label><input type="text" id="eSubs" value="' + esc((u.subNiches || []).join(', ')) + '">' +
      '<label>Audience</label><input type="text" id="eAud" value="' + esc(u.audience || '') + '">' +
      '<label>Themes (comma separated)</label><input type="text" id="eThemes" value="' + esc((u.themes || []).join(', ')) + '">' +
      '<label>Voice and tone</label><input type="text" id="eVoice" value="' + esc(u.voice || '') + '">' +
      '<label>Thumbnail style</label><input type="text" id="eThumb" value="' + esc(u.thumbnailStyle || '') + '" placeholder="For example: painterly, warm light, one close-up face">' +
      '<label>Topics to avoid (comma separated)</label><input type="text" id="eAvoid" value="' + esc((u.avoid || []).join(', ')) + '">' +
      '<label>Notes for the AI</label><textarea id="eNotes" rows="3">' + esc(u.notes || '') + '</textarea>' +
      '<div class="row" style="margin-top:12px"><button class="btn ghost" id="eSave" type="button">Save corrections</button></div><p class="msg" id="eMsg"></p>';
    const cs = id => $(id).value.split(',').map(x => x.trim()).filter(Boolean);
    $('#eSave').onclick = ev => wait(ev.target, '#eMsg', 'Saving…', async () => {
      const r = await api('/api/profile', { method: 'PUT', body: { niche: $('#eNiche').value, subNiches: cs('#eSubs'), audience: $('#eAud').value, themes: cs('#eThemes'), voice: $('#eVoice').value, thumbnailStyle: $('#eThumb').value, avoid: cs('#eAvoid'), notes: $('#eNotes').value } });
      S.profile = r.profile; S.eff = r.effective; paintProfile(); setMsg('#eMsg', 'Saved.');
    });
  }
  async function loadComps() {
    try { S.comps = (await api('/api/competitors')).items; } catch (e) { S.comps = []; }
    $('#nComp').innerHTML = '<p class="eyebrow">Tracked competitors</p>' + (S.comps.length ? S.comps.map(c => '<div class="rowb" style="justify-content:space-between;margin-bottom:6px"><span>' + esc(c.title) + ' <span class="sub">' + (c.subs != null ? fmt(c.subs) + ' subscribers' : '') + (c.recent[0] ? ' · latest: ' + esc(c.recent[0].title) : '') + '</span></span><button class="chip" data-rm="' + esc(c.id) + '" type="button">Remove</button></div>').join('') +
      '<div class="row" style="margin-top:10px"><button class="btn ghost" id="cGaps" type="button">Find gaps against my channel</button></div><p class="msg" id="cMsg"></p><div id="cOut"></div>' : '<p class="empty">None yet. Track a rival on the Rivals tab and it appears here.</p>') +
      note('Add channels on the Rivals tab; they are saved here with their recent titles. Open Rivals and press refresh to sync channels you added before.') + note('Only public information is used. No private competitor analytics are available to anyone.');
    $$('#nComp [data-rm]').forEach(b => b.onclick = async () => { await api('/api/competitors/' + b.dataset.rm + '/remove', { method: 'POST', body: {} }); loadComps(); });
    const g = $('#cGaps'); if (g) g.onclick = ev => wait(ev.target, '#cMsg', 'Comparing…', async () => {
      const r = await api('/api/competitors/gaps', { method: 'POST', body: {} });
      $('#cOut').innerHTML = '<div class="kv"><b>Competitors cover, you do not</b>' + (r.covered.length ? r.covered.map(c => '<div>' + esc(c.topic) + ' <span class="sub">' + esc(c.who.join(', ')) + '</span></div>').join('') : '<span class="sub">Nothing clear.</span>') + '</div>' +
        '<div class="kv"><b>Open space for original angles</b>' + r.gaps.map(x => '<div><b style="text-transform:none;letter-spacing:0;font-size:1rem;color:var(--fg)">' + esc(x.topic) + '</b> ' + conf(x.confidence) + '<div class="sub">' + esc(x.why) + ' Angle: ' + esc(x.originalAngle) + ' Evidence: ' + esc(x.evidence) + '</div><button class="chip" data-focus="' + esc(x.topic) + '" type="button">Find ideas</button></div>').join('') + '</div>' +
        '<div class="kv"><b>Patterns</b>' + list(r.patterns) + '</div><div class="kv"><b>Limits</b>' + list(r.limits) + '</div>' + note('Based on ' + r.basedOn + '.');
      $$('#cOut [data-focus]').forEach(b => b.onclick = () => { S.ideaFocus = b.dataset.focus; location.hash = 'ideas'; });
    });
  }
  async function trackChannel(c) {
    const ch = c.channel || c;
    await api('/api/competitors', { method: 'POST', body: { id: ch.id, title: ch.title, handle: ch.handle, subs: ch.subs, uploadsPerWeek: c.uploadsPerWeek, recent: (c.videos || []).slice(0, 15) } });
  }

  /* ---------- IDEAS ---------- */
  V('ideas').innerHTML = BANNER + head('Ideas', 'Original video ideas grounded in your channel profile, real YouTube search suggestions and your competitors. Duplicates of your past videos, saved and rejected ideas are filtered out.') +
    '<section class="card"><div class="grid2"><div><label>Focus (optional)</label><input type="text" id="iFocus" placeholder="A subject or sub-niche"></div><div><label>Format</label><select id="iFmt"><option value="">Any</option><option value="short">Shorts</option><option value="long">Long-form</option></select></div><div><label>Type</label><select id="iKind"><option value="">Any</option><option value="evergreen">Evergreen</option><option value="trending">Trending</option></select></div><div><label>How many</label><select id="iCount"><option>4</option><option selected>6</option><option>8</option></select></div></div>' +
    '<label style="display:flex;gap:8px;align-items:center;margin-top:12px"><input type="checkbox" id="iDeep" style="width:auto"> Check what already ranks (about 102 YouTube units)</label>' +
    '<div class="row" style="margin-top:12px"><button class="btn" id="iGo" type="button">Find ideas</button></div><p class="msg" id="iMsg"></p></section>' +
    '<div class="seg" id="iSeg"></div><div class="stack" id="iList"></div>';
  async function loadIdeas() {
    if (S.ideaFocus) { $('#iFocus').value = S.ideaFocus; S.ideaFocus = ''; }
    try { S.ideas = (await api('/api/ideas')).items; } catch (e) { setMsg('#iMsg', e.message, true); }
    paintIdeas();
  }
  function paintIdeas() {
    const f = S.ideaFilter, cnt = k => S.ideas.filter(i => k === 'all' || i.status === k).length;
    $('#iSeg').innerHTML = [['new', 'New'], ['saved', 'Saved'], ['developing', 'In progress'], ['rejected', 'Rejected'], ['all', 'All']].map(([k, l]) => '<button type="button" data-f="' + k + '" aria-pressed="' + (f === k) + '">' + l + ' ' + cnt(k) + '</button>').join('');
    $$('#iSeg [data-f]').forEach(b => b.onclick = () => { S.ideaFilter = b.dataset.f; paintIdeas(); });
    const items = S.ideas.filter(i => f === 'all' || i.status === f);
    $('#iList').innerHTML = items.length ? items.map(i =>
      '<article class="card" data-id="' + esc(i.id) + '"><div class="rowb">' + badge(FORMATS[i.format] || i.format) + badge(i.kind) + conf(i.confidence) + (i.subNiche ? badge(i.subNiche) : '') + (i.revisit ? badge('revisit', 'warn') : '') + '</div>' +
      '<h3 style="margin:8px 0 2px;font:700 1.1rem var(--display)">' + esc(i.title) + '</h3><div class="sub">' + esc(i.topic) + '</div><p style="margin-top:8px">' + esc(i.whyItMatters) + '</p>' +
      (i.revisit ? '<p class="sub">New angle: ' + esc(i.newAngle) + (i.similarTo ? ' (close to ' + esc(i.similarTo) + ')' : '') + '</p>' : '') +
      '<details style="margin-top:8px"><summary class="sub" style="cursor:pointer">Research, audience, competition and my assessment</summary>' +
      '<div class="kv"><b>Research behind it</b><div>' + esc(i.research) + '</div></div><div class="kv"><b>Audience</b><div>' + esc(i.audience) + '</div></div><div class="kv"><b>Search intent</b><div>' + esc(i.searchIntent) + '</div></div>' +
      '<div class="kv"><b>Existing coverage</b><div>' + esc(i.competingCoverage) + '</div></div><div class="kv"><b>How to be different</b><div>' + esc(i.differentiation) + '</div></div><div class="kv"><b>Angle</b><div>' + esc(i.angle) + '</div></div>' +
      '<div class="kv"><b>AI opportunity assessment (a judgement)</b><div>' + esc(i.opportunity) + '</div></div><div class="kv"><b>Evidence confidence</b><div class="sub">' + esc(i.confidenceBasis) + ' Data used: ' + (i.basedOn ? i.basedOn.suggestions + ' real search suggestions, ' + i.basedOn.topVideos + ' ranking videos, ' + i.basedOn.competitors + ' tracked channels' : 'n/a') + '.</div></div></details>' +
      '<div class="rowb" style="margin-top:12px"><button class="btn small" data-a="dev" type="button">Develop in Studio</button>' + (i.status !== 'saved' ? '<button class="btn small ghost" data-a="saved" type="button">Save</button>' : '') + (i.status !== 'rejected' ? '<button class="btn small ghost" data-a="rejected" type="button">Reject</button>' : '<button class="btn small ghost" data-a="new" type="button">Restore</button>') + '</div></article>').join('') : '<p class="empty">Nothing here yet.</p>';
    $$('#iList [data-a]').forEach(b => b.onclick = async () => {
      const id = b.closest('article').dataset.id, it = S.ideas.find(x => x.id === id), a = b.dataset.a;
      if (a === 'dev') { b.disabled = true; try { const r = await api('/api/studio/project', { method: 'POST', body: { topic: it.topic, title: it.title, format: it.format === 'short' ? 'short' : (['documentary', 'story', 'tutorial', 'explainer', 'commentary'].includes(it.format) ? it.format : 'long'), ideaId: id } }); S.pendingProject = r.project.id; location.hash = 'studio'; } catch (e) { setMsg('#iMsg', e.message, true); b.disabled = false; } return; }
      const r = await api('/api/ideas/' + id + '/status', { method: 'POST', body: { status: a } }); Object.assign(it, r.item); paintIdeas();
    });
  }
  $('#iGo').onclick = ev => wait(ev.target, '#iMsg', 'Researching ideas…', async () => {
    const r = await api('/api/ideas/generate', { method: 'POST', body: { focus: $('#iFocus').value, format: $('#iFmt').value, kind: $('#iKind').value, count: Number($('#iCount').value), deep: $('#iDeep').checked } });
    S.ideas = [...r.items, ...S.ideas]; S.ideaFilter = 'new'; paintIdeas();
    setMsg('#iMsg', r.items.length + ' new idea' + (r.items.length === 1 ? '' : 's') + '. ' + (r.dropped ? r.dropped + ' dropped as too close to something you already have (compared by ' + r.compare + '). ' : '') + (r.note || ''));
  });

  /* ---------- VIDEO STUDIO ---------- */
  V('studio').innerHTML = BANNER + '<div id="stList"></div><div id="stWork" hidden></div>';
  async function loadStudio() {
    if (S.pendingProject) { const id = S.pendingProject; S.pendingProject = null; return openProject(id); }
    if (S.p) return paintStudio();
    paintStudioList();
  }
  async function paintStudioList() {
    S.p = null; $('#stWork').hidden = true; $('#stList').hidden = false;
    try { S.projects = (await api('/api/studio/projects')).items; } catch (e) { S.projects = []; }
    $('#stList').innerHTML = head('Video Studio', 'From a topic to a production-ready plan: research, script, scenes with continuity, then title, description and tags. Your work is saved at every step.') +
      '<section class="card"><p class="eyebrow">New video</p><label>Topic</label><input type="text" id="nsTopic" placeholder="What is the video about?"><div class="grid2"><div><label>Format</label><select id="nsFmt">' + opt(FORMATS, 'long') + '</select></div><div><label>Length in minutes (Shorts are under 1)</label><input type="number" id="nsMin" value="8" min="1" max="30"></div></div><label>Style or tone (optional)</label><input type="text" id="nsStyle" placeholder="For example: cinematic, reverent, slow build">' +
      '<div class="row" style="margin-top:12px"><button class="btn" id="nsGo" type="button">Create project</button></div><p class="msg" id="nsMsg"></p></section>' +
      '<section class="card"><p class="eyebrow">Projects</p>' + (S.projects.length ? S.projects.map(p => '<div class="rowb" style="justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)"><div><b>' + esc(p.title) + '</b><div class="sub">' + esc(FORMATS[p.format] || p.format) + ' · ' + esc(p.stage) + (p.hasScript ? ' · script' : '') + (p.scenes ? ' · ' + p.scenes + ' scenes' : '') + '</div></div><button class="btn small ghost" data-open="' + esc(p.id) + '" type="button">Open</button></div>').join('') : '<p class="empty">No projects yet. Start from an idea or type a topic above.</p>') + '</section>';
    $('#nsGo').onclick = ev => wait(ev.target, '#nsMsg', 'Creating…', async () => { const r = await api('/api/studio/project', { method: 'POST', body: { topic: $('#nsTopic').value, format: $('#nsFmt').value, minutes: Number($('#nsMin').value), style: $('#nsStyle').value } }); S.p = r.project; S.sub = 'research'; paintStudio(); });
    $$('#stList [data-open]').forEach(b => b.onclick = () => openProject(b.dataset.open));
  }
  async function openProject(id) {
    try { S.p = (await api('/api/studio/project/' + id)).project; } catch (e) { S.p = null; return paintStudioList(); }
    const p = S.p; S.sub = !p.research ? 'research' : !(p.script && p.script.sections.length) ? 'script' : !p.scenes.length ? 'scenes' : !p.packaging ? 'pack' : 'export';
    paintStudio();
  }
  const SUBS = [['research', '1 Research'], ['script', '2 Script'], ['scenes', '3 Scenes'], ['pack', '4 Packaging'], ['export', '5 Export']];
  function paintStudio() {
    const p = S.p; if (!p) return paintStudioList();
    $('#stList').hidden = true; $('#stWork').hidden = false;
    $('#stWork').innerHTML = '<div class="rowb" style="justify-content:space-between"><div><button class="chip" id="stBack" type="button">All projects</button></div><div class="rowb"><button class="chip" id="stThumb" type="button">Thumbnails</button><button class="chip" id="stPlan" type="button">Add to planner</button><button class="chip" id="stDel" type="button">Delete</button></div></div>' +
      '<div><h2 class="h2" id="stTitle">' + esc(p.title) + '</h2><div class="sub">' + esc(FORMATS[p.format]) + (p.format === 'short' ? ', under a minute' : ', about ' + p.minutes + ' min') + ' · ' + esc(p.topic) + '</div></div>' +
      '<div class="seg tabs2" id="stSeg">' + SUBS.map(([k, l]) => '<button type="button" data-ss="' + k + '" aria-pressed="' + (S.sub === k) + '">' + l + '</button>').join('') + '</div><div class="stack" id="stPane"></div>';
    $('#stBack').onclick = paintStudioList;
    $('#stDel').onclick = async ev => { if (!ev.target.dataset.arm) { ev.target.dataset.arm = 1; ev.target.textContent = 'Tap again to delete'; return; } await api('/api/studio/project/' + p.id + '/delete', { method: 'POST', body: {} }); paintStudioList(); };
    $('#stThumb').onclick = () => { S.tpProject = p.id; location.hash = 'thumbs'; };
    $('#stPlan').onclick = async ev => wait(ev.target, '#stMsg', 'Adding…', async () => { await api('/api/planner', { method: 'POST', body: { title: p.title, stage: p.packaging ? 'thumbnail' : p.scenes.length ? 'production' : p.script ? 'script' : 'research', format: p.format === 'short' ? 'short' : 'long', projectId: p.id } }); setMsg('#stMsg', 'Added to the planner.'); });
    $$('#stSeg [data-ss]').forEach(b => b.onclick = () => { collectScenes(); S.sub = b.dataset.ss; paintStudio(); });
    ({ research: paintResearch, script: paintScript, scenes: paintScenes, pack: paintPack, export: paintExport })[S.sub]();
  }
  const paneMsg = '<p class="msg" id="stMsg"></p>';
  function paintResearch() {
    const r = S.p.research;
    $('#stPane').innerHTML = '<section class="card"><div class="rowb"><button class="btn" id="rGo" type="button">' + (r ? 'Research again' : 'Research this topic') + '</button><span class="sub">Searches the web, then plans the video.</span></div>' + paneMsg + '</section>' +
      (r ? '<section class="card">' + (r.warning ? '<p class="sbanner" style="padding:8px;border:1px solid;border-radius:8px">' + esc(r.warning) + '</p>' : '') + '<div class="rowb">' + conf(r.confidence) + badge(r.grounded ? 'web research used' : 'no web research', r.grounded ? 'pos' : 'warn') + '</div>' +
        '<div class="kv"><b>Central message</b><div>' + esc(r.centralMessage) + '</div></div><div class="kv"><b>Audience</b><div>' + esc(r.audience) + '</div></div><div class="kv"><b>Approach</b><div>' + esc(r.approach) + '</div></div><div class="kv"><b>Strongest opening</b><div>' + esc(r.openingIdea) + '</div></div>' +
        '<div class="kv"><b>Key facts</b>' + list(r.facts.map(f => f.fact + (f.note ? ' (' + f.note + ')' : ''))) + '</div><div class="kv"><b>Misconceptions</b>' + list(r.misconceptions.map(m => m.myth + ' → ' + m.reality)) + '</div>' +
        '<div class="kv"><b>Structure</b>' + list(r.structure.map(s => s.heading + ': ' + s.purpose)) + '</div><div class="kv"><b>Check before publishing</b>' + list(r.toVerify) + '</div>' +
        '<div class="kv"><b>Sources the search used</b>' + (r.sources.length ? r.sources.map(s => '<div><a href="' + esc(safeUrl(s.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(s.title) + '</a></div>').join('') : '<span class="sub">None returned.</span>') + '</div>' + note(r.confidenceWhy) + '</section>' : '');
    $('#rGo').onclick = ev => wait(ev.target, '#stMsg', 'Researching…', async () => { S.p = (await api('/api/studio/project/' + S.p.id + '/research', { method: 'POST', body: {} })).project; paintStudio(); });
  }
  function measureText(p) {
    const words = p.script.sections.reduce((a, s) => a + wc(s.narration), 0), target = Math.round((p.format === 'short' ? 1 : p.minutes) * 150);
    const diff = words / target;
    return '<span class="sub">' + words + ' words · about ' + fmtSec(words / 150 * 60) + ' spoken (target ' + target + ' words, calculated at 150 words a minute)</span> ' + (diff > 1.15 ? badge('over length', 'warn') : diff < 0.8 ? badge('short', 'warn') : badge('fits', 'pos'));
  }
  function paintScript() {
    const p = S.p, has = p.script && p.script.sections.length;
    $('#stPane').innerHTML = '<section class="card"><div class="rowb"><button class="btn" id="sGo" type="button">' + (has ? 'Rewrite the whole script' : 'Write the script') + '</button>' + (has ? '<button class="btn ghost" id="sSave" type="button">Save my edits</button>' : '') + '</div>' + (p.research ? '' : note('Tip: run the research first so the script rests on checked facts.')) + paneMsg + '<div id="sMeasure">' + (has ? measureText(p) : '') + '</div></section>' +
      (has ? p.script.sections.map((s, i) => '<section class="card" data-sec="' + esc(s.id) + '"><div class="eyebrow">Section ' + (i + 1) + '</div><input type="text" class="s-h" value="' + esc(s.heading) + '"><textarea class="s-t" rows="' + Math.max(4, Math.min(16, Math.ceil(s.narration.length / 70))) + '" style="margin-top:8px">' + esc(s.narration) + '</textarea><div class="rowb" style="margin-top:8px"><input type="text" class="s-i" placeholder="Optional: what to change in this section" style="flex:1;min-width:180px"><button class="btn small ghost s-r" type="button">Regenerate this section</button></div></section>').join('') : '');
    $('#sGo').onclick = ev => { if (has && !confirm('Replace the whole script? Your edits will be lost.')) return; wait(ev.target, '#stMsg', 'Writing…', async () => { const r = await api('/api/studio/project/' + p.id + '/script', { method: 'POST', body: {} }); S.p = r.project; paintStudio(); }); };
    const save = async () => { S.p.script.sections = $$('#stPane [data-sec]').map(el => ({ id: el.dataset.sec, heading: el.querySelector('.s-h').value, purpose: (S.p.script.sections.find(x => x.id === el.dataset.sec) || {}).purpose || '', narration: el.querySelector('.s-t').value })); S.p = (await api('/api/studio/project/' + p.id, { method: 'PUT', body: { script: S.p.script } })).project; };
    if (has) {
      $('#sSave').onclick = ev => wait(ev.target, '#stMsg', 'Saving…', async () => { await save(); setMsg('#stMsg', 'Saved.'); $('#sMeasure').innerHTML = measureText(S.p); });
      $$('#stPane textarea.s-t').forEach(t => t.oninput = () => { const tmp = { ...S.p, script: { sections: $$('#stPane [data-sec] .s-t').map(x => ({ narration: x.value })) } }; $('#sMeasure').innerHTML = measureText(tmp); });
      $$('#stPane .s-r').forEach(b => b.onclick = ev => wait(ev.target, '#stMsg', 'Rewriting…', async () => { await save(); const el = b.closest('[data-sec]'); S.p = (await api('/api/studio/project/' + p.id + '/script', { method: 'POST', body: { sectionId: el.dataset.sec, instruction: el.querySelector('.s-i').value } })).project; paintStudio(); }));
    }
  }
  const sceneHtml = (s, i) => '<details class="card scene" data-sid="' + esc(s.id) + '"><summary>Scene ' + (i + 1) + ' · ' + s.durationSec + 's <span class="sub">' + esc((s.visual || '').slice(0, 90)) + '</span></summary>' +
    '<div class="g2"><div><label>Duration (seconds)</label><input type="number" data-f="durationSec" min="1" max="60" value="' + s.durationSec + '"></div><div><label>Transition</label><input type="text" data-f="transition" value="' + esc(s.transition) + '"></div></div>' +
    '<label>Narration</label><textarea data-f="narration">' + esc(s.narration) + '</textarea><label>Dialogue (one line each, SPEAKER: words)</label><textarea data-f="dialogue">' + esc(s.dialogue.map(d => d.speaker + ': ' + d.line).join('\n')) + '</textarea>' +
    '<label>Visual direction</label><textarea data-f="visual">' + esc(s.visual) + '</textarea><label>Characters (one per line: name | position | movement | action)</label><textarea data-f="characters" style="min-height:90px">' + esc(s.characters.map(c => [c.name, c.position, c.movement, c.action].join(' | ')).join('\n')) + '</textarea>' +
    '<div class="g2"><div><label>Camera framing</label><input type="text" data-f="framing" value="' + esc(s.camera.framing) + '"></div><div><label>Camera movement</label><input type="text" data-f="cmove" value="' + esc(s.camera.movement) + '"></div></div>' +
    '<label>Lighting</label><input type="text" data-f="lighting" value="' + esc(s.lighting) + '"><label>Environment</label><textarea data-f="environment">' + esc(s.environment) + '</textarea><label>Background</label><textarea data-f="background">' + esc(s.background) + '</textarea><label>Sound design</label><input type="text" data-f="sound" value="' + esc(s.sound) + '">' +
    '<label>Complete AI video prompt</label><textarea data-f="aiPrompt" style="min-height:130px">' + esc(s.aiPrompt) + '</textarea>' +
    '<div class="rowb" style="margin-top:10px"><input type="text" data-f="instr" placeholder="Optional: how should the AI change this scene?" style="flex:1;min-width:180px"><button class="btn small ghost" data-sa="regen" type="button">Regenerate</button></div>' +
    '<div class="rowb" style="margin-top:8px"><button class="chip" data-sa="up" type="button">Move up</button><button class="chip" data-sa="down" type="button">Move down</button><button class="chip" data-sa="add" type="button">Add scene after</button><button class="chip" data-sa="copy" type="button">Copy prompt</button><button class="chip" data-sa="del" type="button">Remove</button></div></details>';
  function readScene(el, base) {
    const f = k => { const x = el.querySelector('[data-f="' + k + '"]'); return x ? x.value : ''; };
    return { ...base, durationSec: Number(f('durationSec')) || base.durationSec, transition: f('transition'), narration: f('narration'), visual: f('visual'), lighting: f('lighting'), environment: f('environment'), background: f('background'), sound: f('sound'), aiPrompt: f('aiPrompt'),
      camera: { framing: f('framing'), movement: f('cmove') },
      dialogue: f('dialogue').split('\n').map(l => { const m = l.match(/^([^:]{1,60}):\s*(.+)$/); return m ? { speaker: m[1].trim(), line: m[2].trim() } : (l.trim() ? { speaker: 'NARRATOR', line: l.trim() } : null); }).filter(Boolean),
      characters: f('characters').split('\n').map(l => { const a = l.split('|').map(x => x.trim()); return a[0] ? { name: a[0], position: a[1] || '', movement: a[2] || '', action: a[3] || '' } : null; }).filter(Boolean) };
  }
  function collectScenes() { const p = S.p; if (!p || S.sub !== 'scenes' || !$$('#stPane [data-sid]').length) return; p.scenes = $$('#stPane [data-sid]').map(el => readScene(el, p.scenes.find(s => s.id === el.dataset.sid) || {})); }
  async function saveScenes() { S.p = (await api('/api/studio/project/' + S.p.id, { method: 'PUT', body: { scenes: S.p.scenes } })).project; }
  function paintScenes() {
    const p = S.p, secs = (p.script && p.script.sections) || [], b = p.bible;
    const missing = secs.filter(s => !p.scenes.some(x => x.sectionId === s.id));
    $('#stPane').innerHTML = (!secs.length ? '<section class="card"><p class="empty">Write the script first.</p></section>' :
      '<section class="card"><p class="eyebrow">Continuity bible</p><p class="sub">Fixed looks for characters, places, props, style and light. Every scene prompt repeats them so the video model keeps them consistent.</p>' +
      (b ? '<label>Visual style</label><textarea id="bStyle" style="min-height:56px">' + esc(b.style) + '</textarea><label>Lighting palette</label><input type="text" id="bLight" value="' + esc(b.lightingPalette) + '"><label>Characters (name | appearance | clothing)</label><textarea id="bChars" style="min-height:110px">' + esc(b.characters.map(c => [c.name, c.appearance, c.clothing].join(' | ')).join('\n')) + '</textarea><label>Locations (name | description)</label><textarea id="bLocs">' + esc(b.locations.map(c => c.name + ' | ' + c.description).join('\n')) + '</textarea>' : '') +
      '<div class="rowb" style="margin-top:10px"><button class="btn ' + (b ? 'ghost' : '') + '" id="bGo" type="button">' + (b ? 'Rebuild bible' : 'Create bible') + '</button>' + (b ? '<button class="btn ghost" id="bSave" type="button">Save bible edits</button>' : '') + '</div></section>' +
      '<section class="card"><div class="rowb"><button class="btn" id="scGo" type="button" ' + (b ? '' : 'disabled') + '>' + (missing.length && missing.length < secs.length ? 'Continue: ' + missing.length + ' section(s) left' : p.scenes.length ? 'Rebuild all scenes' : 'Generate scenes') + '</button>' + (p.scenes.length ? '<button class="btn ghost" id="scSave" type="button">Save scene edits</button>' : '') + '</div><p class="msg" id="stMsg"></p><div class="sub" id="scProg"></div>' + note('Scenes are built one script section at a time. If the free AI limit pauses a long video, press Continue.') + '</section>' +
      p.scenes.map(sceneHtml).join(''));
    if (!secs.length) return;
    $('#bGo').onclick = ev => wait(ev.target, '#stMsg', 'Building…', async () => { S.p = (await api('/api/studio/project/' + p.id + '/bible', { method: 'POST', body: {} })).project; paintStudio(); });
    if (b) $('#bSave').onclick = ev => wait(ev.target, '#stMsg', 'Saving…', async () => {
      const lines = id => $(id).value.split('\n').map(l => l.split('|').map(x => x.trim())).filter(a => a[0]);
      const nb = { ...b, style: $('#bStyle').value, lightingPalette: $('#bLight').value, characters: lines('#bChars').map(a => ({ name: a[0], appearance: a[1] || '', clothing: a[2] || '', voice: (b.characters.find(c => c.name === a[0]) || {}).voice || '' })), locations: lines('#bLocs').map(a => ({ name: a[0], description: a[1] || '' })) };
      S.p = (await api('/api/studio/project/' + p.id, { method: 'PUT', body: { bible: nb } })).project; setMsg('#stMsg', 'Bible saved. Regenerate scenes to apply it everywhere.');
    });
    $('#scGo').onclick = ev => wait(ev.target, '#stMsg', 'Writing scenes…', async () => {
      const all = !missing.length || missing.length === secs.length;
      const todo = all ? secs.map((s, i) => i) : secs.map((s, i) => (missing.includes(s) ? i : -1)).filter(i => i >= 0);
      if (all && p.scenes.length && !confirm('Rebuild every scene? Your scene edits will be replaced.')) return;
      for (let k = 0; k < todo.length; k++) {
        $('#scProg').textContent = 'Section ' + (k + 1) + ' of ' + todo.length + ': ' + secs[todo[k]].heading;
        S.p = (await apiRetry('/api/studio/project/' + p.id + '/scenes', { method: 'POST', body: { sectionIndex: todo[k] } })).project;
      }
      paintStudio();
    });
    if (p.scenes.length) {
      $('#scSave').onclick = ev => wait(ev.target, '#stMsg', 'Saving…', async () => { collectScenes(); await saveScenes(); setMsg('#stMsg', 'Saved.'); });
      $$('#stPane [data-sa]').forEach(btn => btn.onclick = async () => {
        const el = btn.closest('[data-sid]'), a = btn.dataset.sa, sid = el.dataset.sid; collectScenes();
        const i = S.p.scenes.findIndex(s => s.id === sid);
        try {
          if (a === 'copy') return copy(S.p.scenes[i].aiPrompt, btn);
          if (a === 'del') { if (!btn.dataset.arm) { btn.dataset.arm = 1; btn.textContent = 'Tap again'; return; } S.p.scenes.splice(i, 1); }
          else if (a === 'up' && i > 0) [S.p.scenes[i - 1], S.p.scenes[i]] = [S.p.scenes[i], S.p.scenes[i - 1]];
          else if (a === 'down' && i < S.p.scenes.length - 1) [S.p.scenes[i + 1], S.p.scenes[i]] = [S.p.scenes[i], S.p.scenes[i + 1]];
          else if (a === 'regen' || a === 'add') {
            btn.disabled = true; btn.textContent = 'Working…';
            await saveScenes();
            const ins = (el.querySelector('[data-f="instr"]') || {}).value || '';
            S.p = (await apiRetry('/api/studio/project/' + S.p.id + '/scenes', { method: 'POST', body: a === 'regen' ? { sceneId: sid, instruction: ins } : { after: i, instruction: ins } })).project; return paintStudio();
          }
          await saveScenes(); paintStudio();
        } catch (e) { setMsg('#stMsg', e.message, true); btn.disabled = false; }
      });
    }
  }
  function paintPack() {
    const p = S.p, k = p.packaging;
    $('#stPane').innerHTML = '<section class="card"><div class="rowb"><button class="btn" id="kGo" type="button">' + (k ? 'Write again' : 'Write titles, description and tags') + '</button></div>' + (p.script ? '' : note('Write the script first so the description describes the real video.')) + paneMsg + '</section>' +
      (k ? '<section class="card"><p class="eyebrow">Title options</p>' + k.titles.map(t => '<div style="padding:10px 0;border-top:1px solid var(--line)"><div class="rowb" style="justify-content:space-between"><b>' + esc(t.title) + '</b><button class="chip" data-cp="' + esc(t.title) + '" type="button">Copy</button></div><div class="sub">' + badge(t.approach) + ' ' + esc(t.why) + '</div><div class="sub">Accuracy: ' + esc(t.evaluation.accuracy) + ' Clarity: ' + esc(t.evaluation.clarity) + ' Curiosity: ' + esc(t.evaluation.curiosity) + ' Search fit: ' + esc(t.evaluation.searchFit) + ' Weakness: ' + esc(t.evaluation.weakness) + '</div></div>').join('') + '</section>' +
        '<section class="card"><p class="eyebrow">Description</p><textarea id="kDesc" rows="12">' + esc(k.description.text) + '</textarea><div class="rowb" style="margin-top:8px"><button class="chip" id="kCopyD" type="button">Copy description</button><span class="sub" id="kChars">' + k.description.text.length + ' of 5000 characters</span></div><div class="kv"><b>Strengths</b>' + list(k.description.strengths) + '</div><div class="kv"><b>Could be better</b>' + list(k.description.improvements) + '</div></section>' +
        '<section class="card"><p class="eyebrow">Tags</p><div class="rowb">' + k.tags.map(t => '<span class="chip" title="' + esc(t.kind + ': ' + t.why) + '">' + esc(t.tag) + '</span>').join('') + '</div><div class="rowb" style="margin-top:10px"><button class="chip" id="kCopyT" type="button">Copy all tags</button><span class="sub">' + k.tagChars + ' of 500 characters. Tags help only a little with how YouTube understands a video. Titles, thumbnails and content matter far more.</span></div></section>' +
        '<section class="card">' + note(k.note + ' To put these on a live video, open Manage, pick the video and paste them. Nothing changes on YouTube until you approve it there.') + '<div class="row" style="margin-top:8px"><button class="btn ghost small" id="kManage" type="button">Open Manage</button></div></section>' : '');
    $('#kGo').onclick = ev => wait(ev.target, '#stMsg', 'Writing…', async () => { S.p = (await apiRetry('/api/studio/project/' + p.id + '/packaging', { method: 'POST', body: {} })).project; paintStudio(); });
    if (k) {
      $$('#stPane [data-cp]').forEach(b => b.onclick = () => copy(b.dataset.cp, b));
      $('#kCopyD').onclick = ev => copy($('#kDesc').value, ev.target); $('#kCopyT').onclick = ev => copy(k.tags.map(t => t.tag).join(', '), ev.target);
      $('#kDesc').oninput = () => ($('#kChars').textContent = $('#kDesc').value.length + ' of 5000 characters'); $('#kManage').onclick = () => (location.hash = 'manage');
    }
  }
  function paintExport() {
    const p = S.p, prompts = p.scenes.map((s, i) => 'SCENE ' + (i + 1) + ' (' + s.durationSec + 's)\n' + s.aiPrompt).join('\n\n');
    const script = ((p.script && p.script.sections) || []).map(s => s.heading.toUpperCase() + '\n' + s.narration).join('\n\n');
    $('#stPane').innerHTML = '<section class="card"><p class="eyebrow">Video generation</p><p>' + (S.status && S.status.video.providers.length ? 'A provider is connected.' : 'No video generation service is connected, so this app does not generate video. Your scene prompts are complete and ready to paste into any video generator.') + '</p></section>' +
      '<section class="card"><p class="eyebrow">Export</p><div class="rowb"><button class="btn ghost small" id="xS" type="button">Download script (.txt)</button><button class="btn ghost small" id="xP" type="button">Download all scene prompts (.txt)</button><button class="btn ghost small" id="xJ" type="button">Download full project (.json)</button></div>' + (p.scenes.length ? '' : note('There are no scenes yet.')) + '</section>';
    const nm = p.title.replace(/[^\w]+/g, '-').slice(0, 40);
    $('#xS').onclick = () => download(nm + '-script.txt', script); $('#xP').onclick = () => download(nm + '-scene-prompts.txt', prompts); $('#xJ').onclick = () => download(nm + '.json', JSON.stringify(p, null, 2), 'application/json');
  }

  /* ---------- THUMBNAILS ---------- */
  V('thumbs').innerHTML = BANNER + head('Thumbnail Studio', 'Pick a video, get several different concepts, then generate real images with the AI image model. Edit them in plain words.') +
    '<section class="card"><label>Video project</label><select id="tProj"></select><div id="tManual" class="stack" style="margin-top:10px"><div><label>Video title</label><input type="text" id="tTitle"></div><div><label>What the video is about</label><textarea id="tAbout" rows="2"></textarea></div></div><div class="row" style="margin-top:12px"><button class="btn" id="tGo" type="button">Get concepts</button></div><p class="msg" id="tMsg"></p></section>' +
    '<div class="stack" id="tCon"></div><div class="stack" id="tImgs"></div>';
  async function loadThumbs() {
    try { S.projects = (await api('/api/studio/projects')).items; } catch (e) { /* ignore */ }
    $('#tProj').innerHTML = '<option value="">Without a project (type a title)</option>' + S.projects.map(p => '<option value="' + esc(p.id) + '"' + (p.id === S.tpProject ? ' selected' : '') + '>' + esc(p.title) + '</option>').join('');
    $('#tProj').onchange = () => { S.tpProject = $('#tProj').value; $('#tManual').hidden = !!S.tpProject; showImages(); };
    $('#tManual').hidden = !!S.tpProject; showImages();
  }
  async function showImages() {
    let items = []; try { items = (await api('/api/studio/thumbs' + (S.tpProject ? '?projectId=' + enc(S.tpProject) : ''))).items.slice(0, 8); } catch (e) { /* ignore */ }
    S.images = [];
    $('#tImgs').innerHTML = items.length ? '<p class="eyebrow">Saved images</p>' : '';
    for (const it of items) { try { addImage((await api('/api/studio/thumb/' + it.id)).image, true); } catch (e) { /* skip */ } }
  }
  $('#tGo').onclick = ev => wait(ev.target, '#tMsg', 'Thinking up concepts…', async () => {
    const r = await api('/api/studio/thumb/concepts', { method: 'POST', body: { projectId: S.tpProject, title: $('#tTitle').value, about: $('#tAbout').value } });
    S.concepts = r.concepts; S.tTitle = r.title;
    $('#tCon').innerHTML = '<p class="eyebrow">Concepts</p>' + r.concepts.map((c, i) => '<article class="card"><b>' + esc(c.name) + '</b><div class="sub">' + esc(c.idea) + ' · ' + esc(c.emotion) + (c.textOverlay ? ' · text: "' + esc(c.textOverlay) + '"' : '') + '</div><details><summary class="sub" style="cursor:pointer">Image prompt</summary><p class="sub">' + esc(c.imagePrompt) + '</p></details><div class="row" style="margin-top:8px"><button class="btn small" data-c="' + i + '" type="button">Generate image</button></div><p class="msg"></p></article>').join('');
    $$('#tCon [data-c]').forEach(b => b.onclick = ev => { const c = S.concepts[b.dataset.c], m = b.closest('article').querySelector('.msg'); wait(ev.target, m, 'Generating (up to a minute)…', async () => { const x = await api('/api/studio/thumb/image', { method: 'POST', body: { prompt: c.imagePrompt, projectId: S.tpProject, conceptName: c.name } }); addImage(x.image); }); });
  });
  function addImage(img, append) {
    const d = document.createElement('article'); d.className = 'card'; d.dataset.id = img.id;
    d.innerHTML = '<img class="timg" alt="' + esc(img.conceptName || 'Generated thumbnail') + '" src="' + esc(img.dataUrl) + '"><div class="sub" style="margin:6px 0">' + esc(img.conceptName || (img.parent ? 'edited version' : 'image')) + ' · made with ' + esc(img.model) + '</div>' +
      '<div class="rowb"><input type="text" class="ti" placeholder="Change it: for example, make the subject larger" style="flex:1;min-width:200px"><button class="btn small ghost" data-t="edit" type="button">Apply change</button></div>' +
      '<div class="rowb" style="margin-top:8px"><button class="chip" data-t="dl" type="button">Download 1280×720</button><button class="chip" data-t="crit" type="button">Judge it</button><button class="chip" data-t="yt" type="button">Use on a YouTube video</button></div><p class="msg"></p><div class="crit"></div><div class="ytpick"></div>';
    const box = $('#tImgs'); if (append) box.appendChild(d); else box.insertBefore(d, box.children[1] || null);
    if (!box.firstElementChild || !box.firstElementChild.classList.contains('eyebrow')) box.insertAdjacentHTML('afterbegin', '<p class="eyebrow">Images</p>');
    const m = d.querySelector('.msg');
    d.querySelector('[data-t="edit"]').onclick = ev => wait(ev.target, m, 'Editing…', async () => { const x = await api('/api/studio/thumb/image', { method: 'POST', body: { baseImageId: img.id, instruction: d.querySelector('.ti').value, projectId: S.tpProject, conceptName: img.conceptName } }); addImage(x.image); });
    d.querySelector('[data-t="dl"]').onclick = ev => wait(ev.target, m, 'Preparing…', async () => { const j = await exportJpeg(img.dataUrl); const a = document.createElement('a'); a.href = j; a.download = 'thumbnail-1280x720.jpg'; a.click(); });
    d.querySelector('[data-t="crit"]').onclick = ev => wait(ev.target, m, 'Judging…', async () => {
      const j = await exportJpeg(img.dataUrl); const r = await api('/api/ai/thumb', { method: 'POST', body: { image: j, title: S.tTitle || $('#tTitle').value, about: $('#tAbout').value } });
      d.querySelector('.crit').innerHTML = '<div class="kv"><b>AI judgement (' + esc(r.score) + ' of 100, not a prediction)</b><div>' + esc(r.firstSecond) + '</div><div class="sub">' + esc(r.matchesTitle) + '</div>' + list(r.works) + list(r.fixes) + '</div>';
    });
    d.querySelector('[data-t="yt"]').onclick = async ev => {
      const box = d.querySelector('.ytpick');
      if (!(typeof signedIn === 'function' && signedIn())) { setMsg(m, 'Sign in with Google to change a thumbnail on YouTube.', true); return; }
      if (!box.innerHTML) { box.innerHTML = '<label>Which video?</label><select class="ysel"><option>Loading…</option></select><div class="row" style="margin-top:8px"><button class="btn small" data-t="ytgo" type="button">Replace its thumbnail</button></div>'; try { const v = await api('/api/my/videos'); box.querySelector('.ysel').innerHTML = v.videos.map(x => '<option value="' + esc(x.id) + '">' + esc(x.title) + '</option>').join(''); } catch (e) { setMsg(m, e.message, true); return; }
        box.querySelector('[data-t="ytgo"]').onclick = ev2 => { const b2 = ev2.target; if (!b2.dataset.arm) { b2.dataset.arm = 1; b2.textContent = 'Tap again to confirm: this changes your live video'; return; } wait(b2, m, 'Uploading…', async () => { const j = await exportJpeg(img.dataUrl); await api('/api/my/video/thumbnail', { method: 'POST', body: { id: box.querySelector('.ysel').value, image: j } }); setMsg(m, 'Done. The new thumbnail is set on that video.'); delete b2.dataset.arm; }); }; }
    };
  }
  // Cover-fit to 1280x720 and keep the file under YouTube's 2 MB limit.
  function exportJpeg(src) {
    return new Promise((res, rej) => {
      const im = new Image(); im.onload = () => {
        const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
        const sc = Math.max(1280 / im.width, 720 / im.height), w = im.width * sc, h = im.height * sc; x.drawImage(im, (1280 - w) / 2, (720 - h) / 2, w, h);
        for (let q = 0.92; q >= 0.5; q -= 0.1) { const u = c.toDataURL('image/jpeg', q); if (u.length * 0.75 < 1.9e6) return res(u); }
        rej(new Error('Could not shrink the image under 2 MB.'));
      }; im.onerror = () => rej(new Error('Could not read the image.')); im.src = src;
    });
  }

  /* ---------- PLANNER ---------- */
  V('planner').innerHTML = BANNER + head('Planner', 'Move every video from idea to published. Dates are optional.') +
    '<section class="card"><div class="grid2"><div><label>Title</label><input type="text" id="plT"></div><div><label>Stage</label><select id="plS"></select></div><div><label>Publish date</label><input type="text" id="plD" placeholder="YYYY-MM-DD"></div></div><div class="rowb" style="margin-top:12px"><button class="btn" id="plAdd" type="button">Add</button><button class="btn ghost" id="plW" type="button">Suggest next week</button><button class="btn ghost" id="plM" type="button">Suggest next month</button></div><p class="msg" id="plMsg"></p><div id="plSug"></div></section><div class="board" id="plBoard"></div>';
  async function loadPlanner() {
    try { const r = await api('/api/planner'); S.plan = r.items; S.stages = r.stages; } catch (e) { setMsg('#plMsg', e.message, true); }
    $('#plS').innerHTML = opt(Object.fromEntries(S.stages.map(s => [s, s[0].toUpperCase() + s.slice(1)])), 'idea'); paintBoard();
  }
  function paintBoard() {
    $('#plBoard').innerHTML = S.stages.map(st => '<div class="col"><div class="eyebrow" style="margin:0">' + esc(st) + ' ' + S.plan.filter(x => x.stage === st).length + '</div>' + S.plan.filter(x => x.stage === st).sort((a, b) => (a.date || '9').localeCompare(b.date || '9')).map(x =>
      '<div class="pcard" data-id="' + esc(x.id) + '"><b>' + esc(x.title) + '</b>' + (x.format ? '<span class="sub">' + esc(FORMATS[x.format] || x.format) + '</span>' : '') + '<input type="text" class="pd" value="' + esc(x.date) + '" placeholder="YYYY-MM-DD"><select class="ps">' + S.stages.map(s => '<option' + (s === x.stage ? ' selected' : '') + '>' + s + '</option>').join('') + '</select><div class="rowb">' + (x.projectId ? '<button class="chip po" type="button">Open</button>' : '') + '<button class="chip pr" type="button">Remove</button></div></div>').join('') + '</div>').join('');
    $$('#plBoard .pcard').forEach(c => {
      const it = S.plan.find(x => x.id === c.dataset.id), save = async () => { const r = await api('/api/planner', { method: 'POST', body: { ...it, stage: c.querySelector('.ps').value, date: c.querySelector('.pd').value.trim() } }); Object.assign(it, r.item); paintBoard(); };
      c.querySelector('.ps').onchange = () => save().catch(e => setMsg('#plMsg', e.message, true)); c.querySelector('.pd').onchange = () => save().catch(e => setMsg('#plMsg', e.message, true));
      c.querySelector('.pr').onclick = async () => { await api('/api/planner/' + it.id + '/remove', { method: 'POST', body: {} }); S.plan = S.plan.filter(x => x !== it); paintBoard(); };
      const o = c.querySelector('.po'); if (o) o.onclick = () => { S.pendingProject = it.projectId; location.hash = 'studio'; };
    });
  }
  $('#plAdd').onclick = ev => wait(ev.target, '#plMsg', 'Adding…', async () => { const r = await api('/api/planner', { method: 'POST', body: { title: $('#plT').value, stage: $('#plS').value, date: $('#plD').value.trim() } }); S.plan.unshift(r.item); $('#plT').value = ''; paintBoard(); });
  const suggest = h => ev => wait(ev.target, '#plMsg', 'Planning…', async () => {
    const r = await api('/api/planner/suggest', { method: 'POST', body: { horizon: h } }); S.sug = r.items;
    $('#plSug').innerHTML = '<p class="sub" style="margin-top:12px">' + esc(r.summary) + (r.recentUploadsPerWeek != null ? ' (your recent pace, calculated: ' + r.recentUploadsPerWeek + ' a week)' : '') + '</p>' + r.items.map((x, i) => '<div class="rowb" style="justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)"><span><b>' + esc(x.title) + '</b> <span class="sub">' + esc(x.date) + ' · ' + esc(FORMATS[x.format]) + (x.needsIdea ? ' · needs an idea' : '') + ' · ' + esc(x.why) + '</span></span><button class="chip" data-sg="' + i + '" type="button">Add</button></div>').join('') + list(r.cautions);
    $$('#plSug [data-sg]').forEach(b => b.onclick = async () => { const x = S.sug[b.dataset.sg]; const a = await api('/api/planner', { method: 'POST', body: { title: x.title, stage: 'idea', date: x.date, format: x.format } }); S.plan.unshift(a.item); b.remove(); paintBoard(); });
  });
  $('#plW').onclick = suggest('week'); $('#plM').onclick = suggest('month');

  /* ---------- ASSISTANT ---------- */
  V('assistant').innerHTML = BANNER + head('Assistant', 'One assistant that knows your profile, ideas, projects and plan. It answers from your saved data and can start work for you.') +
    '<section class="card"><div class="chat" id="aLog"><p class="empty">Try: What should I make next? · Which of my recent videos did best, and why might that be? · Plan my week.</p></div><div class="row" style="margin-top:12px"><input type="text" id="aIn" placeholder="Ask anything about your channel" style="flex:1"><button class="btn" id="aGo" type="button">Send</button></div><p class="msg" id="aMsg"></p></section>';
  function bub(role, text, actions) {
    const log = $('#aLog'); if (log.querySelector('.empty')) log.innerHTML = '';
    const d = document.createElement('div'); d.className = 'bub ' + (role === 'user' ? 'u' : 'a'); d.textContent = text; log.appendChild(d);
    if (actions && actions.length) { const r = document.createElement('div'); r.className = 'rowb'; actions.forEach(a => { const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.textContent = a.label; b.onclick = () => runAction(a); r.appendChild(b); }); log.appendChild(r); }
    d.scrollIntoView({ block: 'nearest' });
  }
  async function runAction(a) {
    try {
      if (a.type === 'open') location.hash = a.params.tab;
      else if (a.type === 'ideas') { S.ideaFocus = a.params.focus || ''; location.hash = 'ideas'; }
      else if (a.type === 'openProject') { S.pendingProject = a.params.id; location.hash = 'studio'; }
      else if (a.type === 'project') { const r = await api('/api/studio/project', { method: 'POST', body: a.params }); S.pendingProject = r.project.id; location.hash = 'studio'; }
    } catch (e) { setMsg('#aMsg', e.message, true); }
  }
  const send = ev => { const t = $('#aIn').value.trim(); if (!t) return; $('#aIn').value = ''; bub('user', t); wait(ev && ev.target && ev.target.id === 'aGo' ? ev.target : $('#aGo'), '#aMsg', 'Thinking…', async () => { const r = await api('/api/assistant', { method: 'POST', body: { message: t, history: S.chat.slice(-8) } }); S.chat.push({ role: 'user', text: t }, { role: 'assistant', text: r.reply }); bub('assistant', r.reply, r.actions); }); };
  $('#aGo').onclick = send; $('#aIn').addEventListener('keydown', e => { if (e.key === 'Enter') send(); });

  /* ---------- Home: explain my numbers; Settings: workspace status; Rivals: track ---------- */
  const prune = (o, d) => { if (o == null) return o; if (Array.isArray(o)) return o.slice(0, 15).map(x => prune(x, d + 1)); if (typeof o === 'object') { if (d > 4) return undefined; const r = {}; for (const k of Object.keys(o)) { if (/thumb|image|avatar|picture|url/i.test(k)) continue; const v = prune(o[k], d + 1); if (v !== undefined) r[k] = v; } return r; } if (typeof o === 'string') return /^https?:/.test(o) ? undefined : o.slice(0, 80); return o; };
  (function homeCard() {
    const h = V('home'); if (!h) return;
    const s = document.createElement('section'); s.className = 'card'; s.id = 'insCard';
    s.innerHTML = '<p class="eyebrow">Explain my numbers</p><p class="sub">The AI reads the figures already on this page and says what stands out, with the numbers it used and how sure it is.</p><div class="row" style="margin-top:10px"><button class="btn ghost" id="insGo" type="button">Explain my numbers</button></div><p class="msg" id="insMsg"></p><div id="insOut"></div>';
    h.appendChild(s);
    $('#insGo').onclick = ev => wait(ev.target, '#insMsg', 'Reading…', async () => {
      if (typeof AN === 'undefined' || !AN) throw new Error('Connect your channel analytics first. Sign in with Google and open Home.');
      const r = await api('/api/insights', { method: 'POST', body: { data: prune(AN, 0) } });
      $('#insOut').innerHTML = r.insights.map(i => '<div class="kv" style="margin-top:14px"><b>' + conf(i.confidence).replace(/<\/?span[^>]*>/g, '') + '</b><div><b style="text-transform:none;font-size:1rem;color:var(--fg);letter-spacing:0">' + esc(i.finding) + '</b></div><div class="sub">Evidence: ' + esc(i.evidence.join(' · ')) + '</div><div>' + esc(i.possibleMeaning) + '</div><div class="sub">' + esc(i.confidenceWhy) + ' Next step: ' + esc(i.nextStep) + '</div></div>').join('') + list(r.limits) + note(r.kind + '. It does not predict future performance.');
    });
  })();
  (function settingsCard() {
    const st = V('settings'); if (!st) return;
    const c = document.createElement('section'); c.className = 'card'; c.id = 'wsCard'; c.innerHTML = '<p class="eyebrow">Workspace status</p><div id="wsBody" class="sub">Loading…</div>'; st.appendChild(c);
  })();
  async function paintWs() {
    const s = await loadStatus(); if (!s) return;
    $('#wsBody').innerHTML = '<div class="kv"><b>Saved data</b><div>' + (s.database.persistent ? 'Saved permanently in your database.' : esc(s.database.note)) + '</div></div>' +
      '<div class="kv"><b>Text AI</b><div>' + (s.ai.configured ? esc(s.ai.model) + ': ' + s.ai.usedToday + ' of ' + s.ai.dailyLimit + ' requests used today (this server\'s own cap; Google\'s free limits may be lower), ' + s.ai.perMinute + ' a minute' : 'Off. Add GEMINI_API_KEY.') + '</div></div>' +
      '<div class="kv"><b>Image AI</b><div>' + (s.image.configured ? esc(s.image.model) + ': ' + s.image.usedToday + ' of ' + s.image.dailyLimit + ' images today (this server\'s cap). Google decides whether your key may use this model.' : 'Off.') + '</div></div>' +
      '<div class="kv"><b>Idea comparison</b><div>' + esc(s.embeddings.model) + ' (falls back to word overlap if unavailable)</div></div>' +
      '<div class="kv"><b>Video generation</b><div>' + esc(s.video.note) + '</div></div>';
  }
  window.trackRival = d => trackChannel(d).catch(() => {});
  window.untrackRival = id => api('/api/competitors/' + enc(id) + '/remove', { method: 'POST', body: {} }).catch(() => {});

  /* ---------- hook into the page's tab loader ---------- */
  const prev = window.onTab;
  window.onTab = function (name) {
    if (typeof prev === 'function') prev(name);
    if (!NEW_TABS.includes(name) && name !== 'settings' && name !== 'home') return;
    loadStatus();
    if (name === 'niche') loadProfile(); else if (name === 'ideas') loadIdeas(); else if (name === 'studio') loadStudio(); else if (name === 'thumbs') loadThumbs();
    else if (name === 'planner') loadPlanner(); else if (name === 'settings') paintWs();
  };
  // If the page opened straight onto one of the new tabs, load it now.
  if (NEW_TABS.includes(location.hash.slice(1)) && typeof appReady !== 'undefined' && appReady) window.onTab(location.hash.slice(1));
})();

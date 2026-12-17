// Free backend (Cloudflare Worker + KV). See SETUP.md.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (m, s = 400) => { const e = new Error(m); e.status = s; throw e; };
const enc = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const sha = async s => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const sleep = ms => new Promise(r => setTimeout(r, ms));

const SEED = {
  updated: 0,
  streamer: { name: 'seifvenom23', handle: 'seif_venom23', avatar: '', bio: 'Official clips hub for seifvenom23. Follow every clipper and their numbers in one place.',
    socials: [
      { name: 'Kick', label: 'Live streams', url: 'https://kick.com/seifvenom23' },
      { name: 'YouTube', label: 'Official channel', url: 'https://youtube.com/@seifvenom23?si=UI1yoliLM4rvzlqW' },
      { name: 'Instagram', label: 'Photos and stories', url: 'https://www.instagram.com/seifvenom23?knvt=dzd0MXB1eDBvMTZs' },
      { name: 'TikTok', label: 'Short videos', url: 'https://www.tiktok.com/@seif_venom23?_r=1&_t=ZS-9CIqugiEmwi' }] },
  clippers: [
    { id: 'mven', name: 'MVEN.CLIPPER', handle: 'mven_clipper', url: 'https://www.tiktok.com/@mven_clipper?_r=1&_t=ZS-9CIpvgp69R6', avatar: '', videos: [] },
    { id: 'khawaga', name: 'Al-5awaga Clips', handle: 'el7arami_clips', url: 'https://www.tiktok.com/@el7arami_clips?_r=1&_t=ZS-9CIptcNbaRm', avatar: '', videos: [] }]
};

const getDb = async env => (await env.DB.get('db', 'json')) || structuredClone(SEED);
const saveDb = (env, db) => env.DB.put('db', JSON.stringify(db));
const pub = db => ({ streamer: db.streamer, updated: db.updated || 0, clippers: db.clippers.map(({ salt, hash, ...c }) => c) });

async function sign(env, d) {
  const k = await crypto.subtle.importKey('raw', enc.encode('sv|' + env.ADMIN_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64(await crypto.subtle.sign('HMAC', k, enc.encode(d)));
}
async function mint(env, p) { const d = btoa(JSON.stringify({ ...p, exp: Date.now() + 7 * 864e5 })); return d + '.' + await sign(env, d); }
async function verify(env, req) {
  const [d, s] = (req.headers.get('Authorization') || '').replace('Bearer ', '').split('.');
  if (!d || !s || s !== await sign(env, d)) return null;
  const p = JSON.parse(atob(d)); return p.exp > Date.now() ? p : null;
}

const isTT = u => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)tiktok\.com$/.test(x.hostname); } catch { return false; } };
const isImg = u => { try { return new URL(u).protocol === 'https:' && u.length < 500; } catch { return false; } };
const handleOf = u => (u.match(/@([A-Za-z0-9._]+)/) || [])[1] || '';
const clean = (s, n) => String(s || '').trim().slice(0, n);

async function setPass(c, pw) {
  if (String(pw || '').length < 6) fail('Password must be at least 6 characters');
  c.salt = crypto.randomUUID(); c.hash = await sha(c.salt + pw);
}
async function stats(url, retry = true) {
  let j;
  try {
    const r = await fetch('https://www.tikwm.com/api/?url=' + encodeURIComponent(url), { signal: AbortSignal.timeout(8000) });
    if (!r.ok) fail('The TikTok data service answered with an error (' + r.status + '). Try again later.', 502);
    j = await r.json();
  } catch (e) { if (e.status) throw e; fail('The TikTok data service is not reachable right now. Try again later.', 502); }
  const d = j && j.data;
  if (!j || j.code !== 0 || !d) {
    if (retry && /limit/i.test((j && j.msg) || '')) { await sleep(1300); return stats(url, false); }
    fail((j && j.msg) || 'Video not found');
  }
  const views = Number(d.play_count), likes = Number(d.digg_count), ts = Number(d.create_time);
  if (!d.id || ![views, likes, ts].every(Number.isFinite)) fail('The data service returned an unexpected response', 502);
  return { id: String(d.id), views, likes, created: ts * 1000, author: (d.author && d.author.unique_id) || '' };
}
// Fetch slowly first, then re-read the database and merge, so edits made meanwhile are never overwritten.
async function refreshIds(env, targets, max) {
  const res = new Map(); let ok = 0;
  for (const t of targets.slice(0, max)) {
    try { res.set(t.id, { ...(await stats(t.url)), good: 1 }); ok++; } catch (e) { res.set(t.id, { err: e.message }); }
    await sleep(1100);
  }
  const db = await getDb(env);
  for (const c of db.clippers) for (const v of c.videos) {
    const r = res.get(v.id); if (!r) continue;
    v.tried = Date.now();
    if (r.good) { v.views = r.views; v.likes = r.likes; v.updated = Date.now(); delete v.err; } else v.err = r.err;
  }
  if (ok) db.updated = Date.now();
  await saveDb(env, db);
  return { ok, failed: res.size - ok };
}
const queue = vids => [...vids].sort((a, b) => (a.tried || 0) - (b.tried || 0)).map(v => ({ id: v.id, url: v.url }));
const cron = async env => refreshIds(env, queue((await getDb(env)).clippers.flatMap(c => c.videos)), 15);

async function route(req, env, path) {
  if (path === '/api/public') return J(pub(await getDb(env)));
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  let db = await getDb(env);

  if (path === '/api/login') {
    // Brute-force protection: 5 failed attempts per IP lock logins for 15 minutes.
    const rk = 'rl:' + (req.headers.get('CF-Connecting-IP') || 'unknown');
    const tries = +(await env.DB.get(rk)) || 0;
    if (tries >= 5) fail('Too many failed attempts. Try again in 15 minutes.', 429);
    let token = null;
    if (body.role === 'owner') {
      if (env.ADMIN_PASSWORD && await sha(String(body.password || '')) === await sha(env.ADMIN_PASSWORD)) token = await mint(env, { r: 'owner' });
    } else {
      const c = db.clippers.find(x => x.id === body.id);
      if (c && c.hash && await sha(c.salt + String(body.password || '')) === c.hash) token = await mint(env, { r: 'clipper', id: c.id });
    }
    if (!token) { await env.DB.put(rk, String(tries + 1), { expirationTtl: 900 }); fail('Wrong password, or no password has been set yet', 401); }
    if (tries) await env.DB.delete(rk);
    return J({ token });
  }

  const me = await verify(env, req);
  if (!me) fail('Please sign in again', 401);
  if (path === '/api/me') return J(me.r === 'owner' ? { role: 'owner', ...pub(db) } : { role: 'clipper', clipper: pub(db).clippers.find(c => c.id === me.id) });

  if (path.startsWith('/api/owner/')) {
    if (me.r !== 'owner') fail('Owner only', 403);
    if (path === '/api/owner/add') {
      if (!isTT(body.url)) fail('Enter a valid TikTok profile link');
      const c = { id: 'c' + Date.now(), name: clean(body.name, 40) || 'Clipper', url: body.url, handle: handleOf(body.url), avatar: '', videos: [] };
      await setPass(c, body.password); db.clippers.push(c);
    } else if (path === '/api/owner/delete') db.clippers = db.clippers.filter(c => c.id !== body.id);
    else if (path === '/api/owner/password') {
      const c = db.clippers.find(x => x.id === body.id); if (!c) fail('Clipper not found', 404); await setPass(c, body.password);
    } else if (path === '/api/owner/streamer') {
      const s = db.streamer; s.name = clean(body.name, 40) || s.name; s.bio = clean(body.bio, 300);
      s.avatar = body.avatar && isImg(body.avatar) ? body.avatar : '';
    } else if (path === '/api/owner/refresh') return J(await cron(env));
    else fail('Not found', 404);
    await saveDb(env, db); return J(pub(db));
  }

  const id = me.r === 'owner' ? body.id : me.id;
  let c = db.clippers.find(x => x.id === id); if (!c) fail('Clipper not found', 404);
  if (path === '/api/video/refresh') {
    const refresh = await refreshIds(env, queue(c.videos), 15);
    return J({ clipper: pub(await getDb(env)).clippers.find(x => x.id === c.id), refresh });
  }
  if (path === '/api/clipper/update') {
    if (body.name) c.name = clean(body.name, 40);
    if (body.url) { if (!isTT(body.url)) fail('Enter a valid TikTok profile link'); c.url = body.url; c.handle = handleOf(body.url); }
    c.avatar = body.avatar && isImg(body.avatar) ? body.avatar : '';
    if (body.password) await setPass(c, body.password);
  } else if (path === '/api/video/add') {
    if (!isTT(body.url)) fail('Enter a valid TikTok video link');
    const d = await stats(body.url);
    if (d.author && c.handle && d.author.toLowerCase() !== c.handle.toLowerCase()) fail(`This video belongs to @${d.author}, not @${c.handle}`);
    if (db.clippers.some(x => x.videos.some(v => v.id === d.id))) fail('This video is already on the site');
    db = await getDb(env); c = db.clippers.find(x => x.id === id); // re-read after the slow fetch
    if (!c) fail('Clipper not found', 404);
    c.videos.push({ id: d.id, url: body.url, views: d.views, likes: d.likes, created: d.created, updated: Date.now(), tried: Date.now() });
    db.updated = Date.now();
  } else if (path === '/api/video/remove') c.videos = c.videos.filter(v => v.id !== String(body.videoId));
  else fail('Not found', 404);
  await saveDb(env, db);
  return J({ clipper: pub(db).clippers.find(x => x.id === c.id) });
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    try { return await route(req, env, new URL(req.url).pathname); }
    catch (e) { return J({ error: e.message || 'Server error' }, e.status || 500); }
  },
  async scheduled(ev, env, ctx) { ctx.waitUntil(cron(env)); }
};

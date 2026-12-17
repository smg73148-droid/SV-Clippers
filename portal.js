const $ = id => document.getElementById(id);
let me = null;
const say = (t, ok) => { const m = $('msg'); if (m) { m.textContent = t || ''; m.className = 'msg ' + (ok ? 'ok' : 'bad'); } };

async function init() {
  let list;
  try { list = (await Api.call('/api/public')).clippers; }
  catch (e) { $('view').innerHTML = `<div class="panel"><p class="err">${esc(e.message)}</p></div>`; return; }
  if (Api.token()) {
    try { const r = await Api.call('/api/me'); if (r.role === 'clipper') { me = r.clipper; return panel(); } } catch (e) {}
    Api.clear();
  }
  loginView(list);
}
function loginView(list) {
  $('view').innerHTML = `<form class="panel small" id="lf" style="margin-top:6vh">
    <h3>Clipper login</h3>
    <label>Your account</label><select id="who">${list.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select>
    <label>Password</label><input type="password" id="pw" required>
    <p class="msg bad" id="msg"></p>
    <div class="acts"><button class="btn primary">Sign in</button></div>
    <p class="sub" style="margin-top:12px">Don't have a password? Ask the owner to set one for you.</p></form>`;
  $('lf').onsubmit = async e => {
    e.preventDefault();
    try { const r = await Api.call('/api/login', { role: 'clipper', id: $('who').value, password: $('pw').value }); Api.set(r.token); init(); }
    catch (er) { say(er.message); }
  };
}
function panel() {
  const vids = [...(me.videos || [])].sort((a, b) => b.created - a.created);
  $('view').innerHTML = `
    <div class="top"><div><h2>Hi, ${esc(me.name)}</h2><p class="sub" style="margin:0">Manage your videos and profile.</p></div>
      <button class="btn" id="out">Sign out</button></div>
    <div class="panel"><h3>My videos (${vids.length})</h3>
      <p class="sub">Paste a TikTok video link from your own account. Views and likes are fetched automatically and refreshed every 30 minutes.</p>
      <input id="vurl" type="url" placeholder="https://www.tiktok.com/@you/video/123...">
      <div class="acts"><button class="btn primary" id="vadd">Add video</button><button class="btn" id="vref">Refresh numbers</button></div>
      <p class="msg" id="msg"></p>
      ${vids.map(v => `<div class="row"><span><a ${ext(v.url)}>${new Date(v.created).toLocaleDateString()}</a> · ${fmt(v.views)} views · ${fmt(v.likes)} likes</span>
        <button class="btn danger" data-rm="${esc(v.id)}">Remove</button></div>`).join('')}</div>
    <div class="panel"><h3>My profile</h3>
      <label>Display name</label><input id="pn" value="${esc(me.name)}">
      <label>TikTok profile link</label><input id="pu" type="url" value="${esc(me.url)}">
      <label>Profile photo link (optional)</label><input id="pa" type="url" value="${esc(me.avatar || '')}" placeholder="Direct image link, or leave empty for automatic">
      <label>New password (optional)</label><input id="pp" type="password" placeholder="At least 6 characters">
      <div class="acts"><button class="btn primary" id="psave">Save profile</button></div></div>`;
  const run = async (path, body, ok) => {
    say('Working…', true);
    try { const r = await Api.call(path, body); me = r.clipper; panel(); say(typeof ok === 'function' ? ok(r) : ok, true); }
    catch (e) { if (/sign in/i.test(e.message)) { Api.clear(); init(); } else say(e.message); }
  };
  $('out').onclick = () => { Api.clear(); init(); };
  $('vadd').onclick = () => run('/api/video/add', { url: $('vurl').value.trim() }, 'Video added.');
  $('vref').onclick = () => run('/api/video/refresh', {}, r => r.refresh.failed ? `Refreshed ${r.refresh.ok}, failed ${r.refresh.failed}. The data service may be busy; try later.` : 'Numbers refreshed.');
  document.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => confirm('Remove this video?') && run('/api/video/remove', { videoId: b.dataset.rm }, 'Video removed.'));
  $('psave').onclick = () => run('/api/clipper/update', { name: $('pn').value, url: $('pu').value, avatar: $('pa').value, password: $('pp').value }, 'Profile saved.');
}
init();

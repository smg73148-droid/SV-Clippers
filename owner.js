const $ = id => document.getElementById(id);
const say = (t, ok) => { const m = $('msg'); if (m) { m.textContent = t || ''; m.className = 'msg ' + (ok ? 'ok' : 'bad'); } };

async function init() {
  if (Api.token()) {
    try { const r = await Api.call('/api/me'); if (r.role === 'owner') return panel(r); } catch (e) {}
    Api.clear();
  }
  $('view').innerHTML = `<form class="panel small" id="lf" style="margin-top:8vh"><h3>Owner login</h3>
    <label>Password</label><input type="password" id="pw" required><p class="msg bad" id="msg"></p>
    <div class="acts"><button class="btn primary">Sign in</button></div></form>`;
  $('lf').onsubmit = async e => {
    e.preventDefault();
    try { const r = await Api.call('/api/login', { role: 'owner', password: $('pw').value }); Api.set(r.token); init(); }
    catch (er) { say(er.message); }
  };
}
function panel(d) {
  const s = d.streamer;
  $('view').innerHTML = `
    <div class="top"><h2>Owner panel</h2><button class="btn" id="out">Sign out</button></div>
    <div class="panel"><h3>Clippers (${d.clippers.length})</h3>
      ${d.clippers.map(c => `<div class="row"><span>${esc(c.name)} <small>· ${c.videos.length} videos</small></span>
        <div><button class="btn" data-pw="${esc(c.id)}">Set password</button> <button class="btn danger" data-del="${esc(c.id)}">Delete</button></div></div>`).join('')}
      <label style="margin-top:16px">Add a clipper</label>
      <input id="an" placeholder="Name"><input id="au" type="url" placeholder="TikTok profile link" style="margin-top:8px">
      <input id="ap" type="password" placeholder="Password for this clipper (6+ characters)" style="margin-top:8px">
      <div class="acts"><button class="btn primary" id="aadd">Add clipper</button><button class="btn" id="rall">Refresh oldest numbers now</button></div>
      <p class="msg" id="msg"></p></div>
    <div class="panel"><h3>Streamer</h3>
      <label>Name</label><input id="sn" value="${esc(s.name)}"><label>Bio</label><input id="sb" value="${esc(s.bio)}">
      <label>Profile photo link (optional)</label><input id="sa" type="url" value="${esc(s.avatar || '')}">
      <div class="acts"><button class="btn primary" id="ssave">Save streamer</button></div></div>`;
  const run = async (path, body, ok) => {
    say('Working…', true);
    try { const res = await Api.call(path, body); const r = await Api.call('/api/me'); panel(r); say(typeof ok === 'function' ? ok(res) : ok, true); }
    catch (e) { if (/sign in/i.test(e.message)) { Api.clear(); init(); } else say(e.message); }
  };
  $('out').onclick = () => { Api.clear(); init(); };
  $('aadd').onclick = () => run('/api/owner/add', { name: $('an').value, url: $('au').value.trim(), password: $('ap').value }, 'Clipper added.');
  $('rall').onclick = () => run('/api/owner/refresh', {}, r => r.failed ? `Refreshed ${r.ok}, failed ${r.failed}. The data service may be busy; try later.` : `Refreshed ${r.ok} video(s).`);
  $('ssave').onclick = () => run('/api/owner/streamer', { name: $('sn').value, bio: $('sb').value, avatar: $('sa').value }, 'Streamer saved.');
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => confirm('Delete this clipper and all their videos?') && run('/api/owner/delete', { id: b.dataset.del }, 'Clipper deleted.'));
  document.querySelectorAll('[data-pw]').forEach(b => b.onclick = () => { const p = prompt('New password (6+ characters):'); if (p) run('/api/owner/password', { id: b.dataset.pw, password: p }, 'Password updated.'); });
}
init();

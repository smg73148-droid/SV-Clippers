const Api = {
  token: () => localStorage.getItem('sv_token'),
  set: t => localStorage.setItem('sv_token', t),
  clear: () => localStorage.removeItem('sv_token'),
  async call(path, body) {
    if (!API_URL) throw new Error('Backend not connected. Set API_URL in js/config.js (see SETUP.md).');
    const h = { 'Content-Type': 'application/json' };
    if (Api.token()) h.Authorization = 'Bearer ' + Api.token();
    let r, j;
    try { r = await fetch(API_URL + path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined }); j = await r.json(); }
    catch (e) { throw new Error('Could not reach the server. Check your connection.'); }
    if (!r.ok) throw new Error(j.error || 'Request failed');
    return j;
  }
};

function renderStats() {
  const tf = App.tf;
  const t = App.state.clippers.reduce((a, c) => {
    const s = statsOf(c, tf);
    a.videos += +s.videos || 0; a.views += +s.views || 0; a.likes += +s.likes || 0; return a;
  }, zero());
  document.getElementById('stats').innerHTML = `
    <div class="stats-head">
      <div><h2>Performance</h2><p class="sub">Combined totals for all clippers.${App.state.updated ? ' Last successful update ' + ago(App.state.updated) + '.' : ' No successful update yet.'}</p></div>
      <div class="tabs" id="tf-tabs">
        ${Object.entries(TF).map(([k, v]) => `<button data-tf="${k}" class="${k === tf ? 'on' : ''}">${v}</button>`).join('')}
      </div>
    </div>
    <div class="kpis">
      <div class="kpi"><small>Videos</small><b>${fmt(t.videos)}</b></div>
      <div class="kpi"><small>Views</small><b>${fmt(t.views)}</b></div>
      <div class="kpi"><small>Likes</small><b>${fmt(t.likes)}</b></div>
      <div class="kpi"><small>Revenue</small><b>${money()}</b></div>
    </div>`;
  document.querySelectorAll('#tf-tabs button').forEach(b => b.onclick = () => { App.tf = b.dataset.tf; renderAll(); });
}

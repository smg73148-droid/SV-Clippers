function renderLeaderboard() {
  const key = App.sort, tf = App.tf;
  const val = c => statsOf(c, tf)[key];
  const sorted = [...App.state.clippers].sort((a, b) => val(b) - val(a));
  const max = Math.max(1, ...sorted.map(val));
  const names = { views: 'Views', videos: 'Videos', likes: 'Likes' };
  document.getElementById('leaderboard').innerHTML = `
    <div class="lb-head">
      <div><h2>Leaderboard</h2><p class="sub">Ranked by ${names[key].toLowerCase()} · ${TF[tf].toLowerCase()}</p></div>
      <div class="tabs" id="sort-tabs">
        ${Object.entries(names).map(([k, v]) => `<button data-sort="${k}" class="${k === key ? 'on' : ''}">${v}</button>`).join('')}
      </div>
    </div>
    <div class="lb">
      ${sorted.map((c, i) => `
        <div class="lb-row">
          <span class="lb-rank">${i + 1}</span>${avatarTag(c)}
          <div><b>${esc(c.name)}</b><div class="lb-bar"><i style="width:${Math.round(val(c) / max * 100)}%"></i></div></div>
          <span class="lb-val">${fmt(val(c))}</span>
        </div>`).join('') || '<div class="empty">Nothing to rank yet.</div>'}
    </div>`;
  document.querySelectorAll('#sort-tabs button').forEach(b => b.onclick = () => { App.sort = b.dataset.sort; renderLeaderboard(); });
}

function renderClippers() {
  const list = App.state.clippers;
  const cards = list.map(c => {
    const s = statsOf(c, App.tf);
    return `<article class="clipper">
      <div class="clipper-top">${avatarTag(c)}
        <div><h3>${esc(c.name)}</h3><small>@${esc(c.handle)}</small></div></div>
      <dl>
        <div><dt>Videos</dt><dd>${fmt(s.videos)}</dd></div>
        <div><dt>Views</dt><dd>${fmt(s.views)}</dd></div>
        <div><dt>Likes</dt><dd>${fmt(s.likes)}</dd></div>
        <div><dt>Revenue</dt><dd>${money()}</dd></div>
      </dl>
      <a class="btn" ${ext(c.url)}>Open TikTok</a>
    </article>`;
  }).join('');
  document.getElementById('clippers').innerHTML = `
    <h2>Clippers</h2><p class="sub">${list.length} official clippers · ${TF[App.tf].toLowerCase()}</p>
    ${list.length ? `<div class="clipper-grid">${cards}</div>` : `<div class="empty">${App.offline ? 'Could not load the clippers right now. ' + esc(App.error) : 'No clippers yet.'}</div>`}`;
}

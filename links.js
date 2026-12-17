function renderLinks() {
  document.getElementById('links').innerHTML = `
    <h2>Official links</h2><p class="sub">Follow ${esc(App.state.streamer.name)} everywhere.</p>
    <div class="link-grid">
      ${App.state.streamer.socials.map(s => `
        <a class="link-card" ${ext(s.url)}><i>${esc(s.name[0])}</i><div><b>${esc(s.name)}</b><small>${esc(s.label)}</small></div></a>`).join('')}
    </div>`;
}

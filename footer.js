function renderFooter() {
  document.getElementById('site-footer').innerHTML = `
    <div class="wrap"><span>© 2026 ${esc(App.state.streamer.name)} clippers${App.offline ? ' · Data unavailable: ' + esc(App.error) : ''}</span>
    <a href="owner-admin.html">Owner login</a></div>`;
}

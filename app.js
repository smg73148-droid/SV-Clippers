function renderAll() {
  renderHero(); renderStats(); renderClippers(); renderLeaderboard(); renderLinks(); renderFooter();
}
(async () => {
  renderHeader();
  try { App.state = await Api.call('/api/public'); }
  catch (e) { App.state = JSON.parse(JSON.stringify(DEFAULTS)); App.offline = true; App.error = e.message; }
  renderAll();
})();
  
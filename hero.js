function renderHero() {
  const s = App.state.streamer;
  const tiktok = s.socials.find(x => x.name === 'TikTok');
  const kick = s.socials.find(x => x.name === 'Kick');
  document.getElementById('hero').innerHTML = `
    <div class="hero-row">
      ${avatarTag(s)}
      <div>
        <h1>${esc(s.name)} clippers</h1>
        <p>${esc(s.bio)}</p>
        <div class="hero-btns">
          ${kick ? `<a class="btn primary" ${ext(kick.url)}>Watch on Kick</a>` : ''}
          ${tiktok ? `<a class="btn" ${ext(tiktok.url)}>TikTok</a>` : ''}
        </div>
      </div>
    </div>`;
}

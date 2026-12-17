const TF = { daily: 'Today', weekly: 'Last 7 days', monthly: 'Last 30 days', yearly: 'Last 365 days' };
const zero = () => ({ videos: 0, views: 0, likes: 0 });
// Empty, honest fallback used only when the server cannot be reached (no invented numbers).
const DEFAULTS = { streamer: { name: 'seifvenom23', handle: 'seif_venom23', bio: '', avatar: '', socials: [] }, clippers: [], updated: 0 };
const App = { tf: 'weekly', sort: 'views', state: JSON.parse(JSON.stringify(DEFAULTS)), offline: false, error: '' };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n || 0).toLocaleString('en-US');
const money = () => '$0.00'; // revenue is intentionally always zero
const safeUrl = u => (/^https?:\/\//i.test(String(u)) ? String(u) : '#'); // blocks javascript: and other schemes
const ext = url => `href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer"`;
const initials = n => (n || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';
function fallbackAvatar(name) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#e3f3ec"/><text x="50" y="62" text-anchor="middle" font-family="Arial" font-weight="700" font-size="38" fill="#0b7a4b">${initials(name)}</text></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
function avatarTag(item, cls = '') {
  const src = item.avatar || `https://unavatar.io/tiktok/${encodeURIComponent(item.handle || '')}?fallback=false`;
  return `<img class="avatar ${cls}" src="${esc(src)}" alt="${esc(item.name)}" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='${fallbackAvatar(item.name)}'">`;
}
// Stats are computed from each clipper's videos using the video's publish date.
function statsOf(c, tf) {
  const d = new Date(), now = Date.now();
  const start = { daily: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), weekly: now - 7 * 864e5, monthly: now - 30 * 864e5, yearly: now - 365 * 864e5 }[tf];
  return (c.videos || []).filter(v => v.created >= start)
    .reduce((a, v) => ({ videos: a.videos + 1, views: a.views + (+v.views || 0), likes: a.likes + (+v.likes || 0) }), zero());
}
function ago(t) {
  if (!t) return '';
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago';
}

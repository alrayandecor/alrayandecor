// يحوّل رابط فيديو (يوتيوب/إنستغرام/تيك توك) إلى {platform, external_id}. نبني رابط التضمين من المعرّف فقط، لا من النص المُدخل.
export function parseVideoUrl(input) {
  let u; try { u = new URL(String(input).trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.replace(/^www\.|^m\./, '');
  const seg = u.pathname.split('/').filter(Boolean);
  const yt = /^[\w-]{11}$/;
  if (host === 'youtu.be' && yt.test(seg[0] || '')) return { platform: 'youtube', external_id: seg[0] };
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (seg[0] === 'watch' && yt.test(u.searchParams.get('v') || '')) return { platform: 'youtube', external_id: u.searchParams.get('v') };
    if (['shorts', 'embed', 'live', 'v'].includes(seg[0]) && yt.test(seg[1] || '')) return { platform: 'youtube', external_id: seg[1] };
  }
  if (host === 'instagram.com' && ['p', 'reel', 'reels', 'tv'].includes(seg[0]) && /^[\w-]{5,}$/.test(seg[1] || '')) {
    return { platform: 'instagram', external_id: `${seg[0] === 'reels' ? 'reel' : seg[0]}/${seg[1]}` };
  }
  if (host === 'tiktok.com') { const i = seg.indexOf('video'); if (i > -1 && /^\d{8,25}$/.test(seg[i + 1] || '')) return { platform: 'tiktok', external_id: seg[i + 1] }; }
  return null;
}
export function embedUrl(platform, id) {
  if (platform === 'youtube' && /^[\w-]{11}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
  if (platform === 'instagram' && /^(p|reel|tv)\/[\w-]+$/.test(id)) return `https://www.instagram.com/${id}/embed`;
  if (platform === 'tiktok' && /^\d{8,25}$/.test(id)) return `https://www.tiktok.com/embed/v2/${id}`;
  return null;
}
export const thumbUrl = (platform, id) => (platform === 'youtube' ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null);

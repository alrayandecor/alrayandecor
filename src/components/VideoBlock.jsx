'use client';

import { useState } from 'react';
import { parseVideoUrl, embedUrl, thumbUrl } from '@/lib/video';
// فيديو بتحميل كسول: لا يُحمَّل شيء قبل الضغط على التشغيل. يدعم رابط (يوتيوب/إنستغرام/تيك توك) أو ملف مرفوع.
export default function VideoBlock({ video, title, t }) {
  const [on, setOn] = useState(false);
  if (!video) return null;
  if (video.path) return <video className="vidfile" controls preload="none" playsInline src={video.path} aria-label={title} />;
  const p = parseVideoUrl(video.url); const src = p && embedUrl(p.platform, p.external_id); const th = p && thumbUrl(p.platform, p.external_id);
  if (!src) return <a href={video.url} target="_blank" rel="noopener noreferrer" className="btn sm">{t.pg.video}</a>;
  return (
    <div className={`vbox ${p.platform !== 'youtube' ? 'tallbox' : ''}`}>
      {on ? <iframe src={src} title={title} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        : <button type="button" className="vplay" onClick={() => setOn(true)} aria-label={`${t.play}: ${title}`}>{th ? <img src={th} alt="" loading="lazy" /> : <span className="vbrand">{p.platform}</span>}<span className="vtri" aria-hidden="true" /></button>}
    </div>
  );
}

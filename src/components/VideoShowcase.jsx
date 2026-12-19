'use client';

import { useState } from 'react';
import { embedUrl, thumbUrl } from '@/lib/video';

const NAMES = { youtube: 'YouTube', instagram: 'Instagram', tiktok: 'TikTok' };
// تحميل كسول: لا يُحمَّل أي iframe إلا بعد الضغط على التشغيل. صور يوتيوب المصغّرة تُحمَّل lazy.
export default function VideoShowcase({ videos, lang, t }) {
  const [playing, setPlaying] = useState(null);
  return (
    <div className="vgrid">
      {videos.map((v) => {
        const title = (lang === 'en' ? v.title_en || v.title_ar : v.title_ar || v.title_en) || NAMES[v.platform];
        const src = embedUrl(v.platform, v.external_id); const th = thumbUrl(v.platform, v.external_id);
        const tall = v.platform !== 'youtube';
        return (
          <figure key={v.id} className={`vcard ${tall ? 'tall' : ''}`}>
            <div className="vbox">
              {playing === v.id && src ? (
                <iframe src={src} title={title} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
              ) : (
                <button type="button" className={`vplay ${v.platform}`} onClick={() => setPlaying(v.id)} aria-label={`${t.play}: ${title}`}>
                  {th ? <img src={th} alt="" loading="lazy" /> : <span className="vbrand">{NAMES[v.platform]}</span>}
                  <span className="vtri" aria-hidden="true" />
                </button>
              )}
            </div>
            <figcaption>{title}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}

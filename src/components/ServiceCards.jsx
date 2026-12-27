'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

export default function ServiceCards({ items, quoteLabel, closeLabel }) {
  const [sel, setSel] = useState(null);
  const ref = useRef(null);
  useEffect(() => { if (sel) ref.current?.showModal(); }, [sel]);
  return (
    <>
      <div className="sgrid">
        {items.map((x) => (
          <button type="button" key={x.id} id={x.anchor} className="scard" onClick={() => setSel(x)} aria-haspopup="dialog">
            <span className="shot">{x.img && <img src={x.img} alt="" loading="lazy" />}</span>
            <span className="ttl">{x.title}</span>
          </button>
        ))}
      </div>
      {sel && (
        <dialog ref={ref} className="sd" aria-label={sel.title} onClose={() => setSel(null)} onClick={(e) => e.target === ref.current && ref.current.close()}>
          {sel.img && <img className="shot" src={sel.img} alt={sel.title} />}
          <div className="in">
            <h3>{sel.title}</h3>
            {sel.desc && <p>{sel.desc}</p>}
            {sel.list?.length > 0 && <ul>{sel.list.map((l) => <li key={l}>{l}</li>)}</ul>}
            <div className="acts">
              <Link className="btn" href={sel.quote}>{quoteLabel}</Link>
              {sel.more && <Link href={sel.more.href}>{sel.more.label}</Link>}
              <button type="button" className="chip" onClick={() => ref.current.close()}>{closeLabel}</button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}

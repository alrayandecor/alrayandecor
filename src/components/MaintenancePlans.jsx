'use client';
import { useState } from 'react';
import QuoteForm from './QuoteForm';
// باقات الصيانة والضمان + زر طلب التعاقد المباشر: يملأ نموذج الطلب (الخدمة "أخرى" ونص الباقة) ويحفظه في نفس قاعدة طلبات العملاء.
export default function MaintenancePlans({ plans, services, lang, t }) {
  const en = lang === 'en';
  const [sel, setSel] = useState(null);
  const choose = (p) => {
    setSel(p);
    setTimeout(() => document.getElementById('contract-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };
  const nm = (p) => (en ? p.name_en || p.name_ar : p.name_ar);
  return (
    <>
      <div className="plans">
        {plans.length === 0 && <div className="empty">{t.plansEmpty}</div>}
        {plans.map((p) => (
          <article key={p.id} className={`plan ${p.highlight ? 'hl' : ''}`}>
            {p.highlight && <span className="ribbon">{t.featured}</span>}
            <h3>{nm(p)}</h3>
            <p className="aud">{en ? p.audience_en || p.audience_ar : p.audience_ar}</p>
            <ul>{(en ? p.features_en : p.features_ar).map((x) => <li key={x}>{x}</li>)}</ul>
            <button className="btn" onClick={() => choose(p)}>{t.requestContract}</button>
          </article>
        ))}
      </div>
      <p className="plannote">{t.mainNote}</p>
      <div id="contract-form" className="contract">
        <h3>{t.contractFormTitle}{sel ? `: ${nm(sel)}` : ''}</h3>
        <QuoteForm key={sel?.id || 'none'} services={services} lang={lang} t={t}
          initial={sel ? { service: 'other', serviceOther: `${en ? 'Maintenance/warranty contract' : 'عقد صيانة وضمان'}: ${nm(sel)}`, details: `${t.contractFor} ${nm(sel)}\n` } : {}} />
      </div>
    </>
  );
}

'use client';

import { useState, useEffect } from 'react';
import QuoteForm from './QuoteForm';
import CompanyForm from './CompanyForm';
// مساران منفصلان: الأفراد / الشركات والمشاريع. الرابط /request#company يفتح مسار الشركات مباشرة.
export default function RequestTabs({ services, lang, t }) {
  const [tab, setTab] = useState('individual');
  useEffect(() => { if (location.hash === '#company') setTab('company'); }, []);
  return (
    <div className="reqtabs">
      <div className="tabs" role="tablist">
        {[['individual', t.pg.tabInd, t.pg.tabIndDesc], ['company', t.pg.tabCo, t.pg.tabCoDesc]].map(([k, l, d]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}><b>{l}</b><small>{d}</small></button>))}
      </div>
      <div className="quotebox" id={tab === 'company' ? 'company' : 'individual'}>
        {tab === 'individual' ? <QuoteForm services={services} lang={lang} t={t} /> : <CompanyForm lang={lang} t={t} />}
      </div>
    </div>
  );
}

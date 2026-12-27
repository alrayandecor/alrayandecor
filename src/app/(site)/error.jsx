'use client';
export default function Error({ reset }) {
  return (
    <div role="alert" style={{ padding: '80px 16px', textAlign: 'center' }}>
      <p>تعذّر تحميل الصفحة. Something went wrong.</p>
      <button type="button" className="btn" onClick={reset}>إعادة المحاولة / Retry</button>
    </div>
  );
}

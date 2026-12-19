export const runtime = 'edge';

// شاشة تحميل هيكلية (Skeleton) تظهر أثناء جلب بيانات الصفحة.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="loading">
      <div className="sk-hero"><div className="wrap"><div className="sk sk-l" style={{ width: '34%' }} /><div className="sk sk-xl" style={{ width: '62%' }} /><div className="sk sk-l" style={{ width: '48%' }} /><div className="sk sk-btn" /></div></div>
      <div className="wrap sk-grid">{[0, 1, 2].map((i) => <div key={i} className="sk sk-card" />)}</div>
      <div className="wrap sk-rows"><div className="sk sk-img" /><div><div className="sk sk-l" style={{ width: '70%' }} /><div className="sk sk-l" /><div className="sk sk-l" style={{ width: '85%' }} /></div></div>
    </div>
  );
}

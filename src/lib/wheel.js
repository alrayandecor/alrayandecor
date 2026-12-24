// منطق عجلة الحظ (دوال نقية قابلة للاختبار). الشرائح الست بالتبادل: لا تتجاور جائزتان متشابهتان.
export const SLOTS = [
  // ar/en = [سطر كبير (الرقم)، سطر صغير (الوصف)]
  { id: 's1', kind: '15', ar: ['15%', 'خصم'], en: ['15%', 'OFF'], full_ar: 'خصم 15%', full_en: '15% off' },
  { id: 's2', kind: '20', ar: ['20%', 'خصم'], en: ['20%', 'OFF'], full_ar: 'خصم 20%', full_en: '20% off' },
  { id: 's3', kind: '50D', ar: ['50%', 'خصم التصميم'], en: ['50%', 'OFF DESIGN'], full_ar: 'خصم 50% على التصميم', full_en: '50% off the design service' },
  { id: 's4', kind: '15', ar: ['15%', 'خصم'], en: ['15%', 'OFF'], full_ar: 'خصم 15%', full_en: '15% off' },
  { id: 's5', kind: '20', ar: ['20%', 'خصم'], en: ['20%', 'OFF'], full_ar: 'خصم 20%', full_en: '20% off' },
  { id: 's6', kind: null, ar: ['جرّب', 'غدًا'], en: ['Try', 'tomorrow'], full_ar: 'جرّب مرة ثانية غدًا', full_en: 'Try again tomorrow' }
];
// احتمالات كل شريحة (بنفس ترتيب الشرائح). الافتراضي: متساوية. عدّليها هنا إن أردتِ مثلًا جعل خصم 50% أقل احتمالًا.
export const WEIGHTS = [1, 1, 1, 1, 1, 1];
export const STORAGE = { last: 'rayan_wheel_last', prize: 'rayan_wheel_prize' };
export const PRIZE_TTL_DAYS = 7;

export function secureRandom() { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return a[0] / 4294967296; }
export function pickSlot(rand = secureRandom, weights = WEIGHTS) {
  const total = weights.reduce((x, y) => x + y, 0); let r = rand() * total;
  for (let i = 0; i < weights.length; i++) { if (r < weights[i]) return i; r -= weights[i]; }
  return weights.length - 1;
}
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function makeCode(kind, rand = secureRandom) {
  let s = ''; for (let i = 0; i < 6; i++) s += ALPHA[Math.floor(rand() * ALPHA.length)];
  return `RAYAN${kind}-${s}`;
}
export const CODE_RE = /^RAYAN(15|20|50D)-[A-Z0-9]{4,8}$/;
export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const canSpin = (lastKey, now = new Date()) => lastKey !== todayKey(now);
// الشريحة i مركزها عند الزاوية i*60 (الشريحة 0 تكون في أعلى العجلة، تحت المؤشر، عند البداية)
export const slotCenter = (i) => i * 60;
// زاوية الدوران النهائية (للأمام دائمًا، 5 لفّات كاملة على الأقل) بحيث يقف مؤشر الأعلى عند مركز الشريحة المختارة.
export function finalRotation(prev, i, jitter = 0) {
  const base = Math.ceil(prev / 360) * 360 + 360 * 5;
  return base + (360 - slotCenter(i)) + jitter;
}
// أي شريحة تقع تحت المؤشر عند زاوية دوران معيّنة (للتحقق في الاختبار)
export function slotAtTop(rotation) { const a = ((360 - (rotation % 360)) % 360 + 360) % 360; return Math.floor((a + 30) / 60) % 6; }

// --- التخزين في المتصفح (تُستدعى من مكونات العميل فقط)
export function readPrize() {
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE.prize) || 'null');
    if (!p || !CODE_RE.test(p.code || '')) return null;
    if (Date.now() - p.at > PRIZE_TTL_DAYS * 864e5) { localStorage.removeItem(STORAGE.prize); return null; }
    return p;
  } catch { return null; }
}
export function savePrize(p) { try { localStorage.setItem(STORAGE.prize, JSON.stringify(p)); window.dispatchEvent(new Event('rayan-prize')); } catch {} }
export function clearPrize() { try { localStorage.removeItem(STORAGE.prize); window.dispatchEvent(new Event('rayan-prize')); } catch {} }

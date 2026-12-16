// ضغط الصور في المتصفح قبل الرفع: نسخة كبيرة (1600px) ونسخة مصغرة (600px) بصيغة WebP.
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_UPLOAD_MB = 10;
export function validateImage(file) {
  if (!ALLOWED.includes(file.type)) return 'نوع الملف غير مدعوم. المسموح: JPEG وPNG وWebP.';
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return `حجم الصورة أكبر من ${MAX_UPLOAD_MB} ميجابايت.`;
  return null;
}
async function resize(img, max, quality) {
  const r = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('تعذّر معالجة الصورة'))), 'image/webp', quality));
}
export async function processImage(file) {
  const bmp = await createImageBitmap(file);
  const full = await resize(bmp, 1600, 0.82);
  const thumb = await resize(bmp, 600, 0.78);
  return { full, thumb };
}

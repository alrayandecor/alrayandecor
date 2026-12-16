import { cookies } from 'next/headers';
export function getLang() {
  const v = cookies().get('lang')?.value;
  return v === 'en' ? 'en' : 'ar';
}

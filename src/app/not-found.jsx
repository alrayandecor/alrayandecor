export const runtime = 'edge';

import Link from 'next/link';
export default function NotFound() {
  return (<div className="wrap section"><h2>404</h2><p>الصفحة غير موجودة / Page not found</p><Link className="btn" href="/">الرئيسية / Home</Link></div>);
}

'use client';

import { useEffect } from 'react';
// يسجّل service worker بسيط (صفحة بلا اتصال فقط). لا يخزّن بيانات الطلبات ولا الـ API.
export default function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  return null;
}

'use client';
import { createContext } from 'react';
// دور المستخدم الحالي في لوحة التحكم (owner / editor / sales). للواجهة فقط: الحماية الفعلية في قاعدة البيانات (RLS) وفي واجهات الخادم.
export const AdminCtx = createContext({ role: 'owner', email: '' });
export const ACCESS = { // المسار -> الأدوار المسموح لها
  '/admin': ['owner', 'editor', 'sales'], '/admin/quotes': ['owner', 'sales'], '/admin/users': ['owner'], '/admin/backup': ['owner'],
  '/admin/projects': ['owner', 'editor'], '/admin/media': ['owner', 'editor'], '/admin/services': ['owner', 'editor'], '/admin/content': ['owner', 'editor'],
  '/admin/pages': ['owner', 'editor'], '/admin/partners': ['owner', 'editor'], '/admin/files': ['owner', 'editor'], '/admin/settings': ['owner', 'editor']
};
export const canOpen = (role, path) => { const k = Object.keys(ACCESS).filter((p) => path === p || path.startsWith(p + '/')).sort((a, b) => b.length - a.length)[0]; return !k || ACCESS[k].includes(role); };

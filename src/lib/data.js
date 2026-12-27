import { company } from '@/config/company';
import servicesDefault from '@/config/services.data.json';
import plansDefault from '@/config/plans.data.json';
import { CONTENT, HOME_SECTIONS } from '@/config/content';
import { createClient } from '@supabase/supabase-js';
import { publicUrl, fileUrl, hasSupabase } from './supabase';

// عميل للخادم بدون جلسة. يقرأ فقط ما تسمح به سياسات RLS للزوار (المنشور فقط).
function server() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
    global: { fetch: (u, o) => fetch(u, { ...o, next: { revalidate: 30 } }) }
  });
}

const fallbackServices = servicesDefault.map((s) => ({ id: null, slug: s.slug, sort_order: s.sort, title_ar: s.title_ar, title_en: s.title_en,
  short_ar: s.short_ar, short_en: s.short_en, summary_ar: s.summary_ar, summary_en: s.summary_en, items_ar: s.items_ar, items_en: s.items_en, image: null }));

export async function getServices() {
  if (!hasSupabase) return { services: fallbackServices, all: fallbackServices, ok: false };
  try {
    const { data, error } = await server().from('services').select('*').order('sort_order');
    if (error || !Array.isArray(data) || !data.length) return { services: fallbackServices, all: fallbackServices, ok: false };
    // نملأ القيم الناقصة حتى لا ينهار الموقع إن كان صف في قاعدة البيانات غير مكتمل
    const all = data.map((s) => ({ ...s, items_ar: s.items_ar || [], items_en: s.items_en || [], summary_ar: s.summary_ar || '', summary_en: s.summary_en || '',
      short_ar: s.short_ar || s.title_ar || '', short_en: s.short_en || s.title_en || '', title_en: s.title_en || s.title_ar || '', is_other: !!s.is_other, image: publicUrl(s.image_path) }));
    // services = الخدمات المعروضة في الموقع (بدون «خدمة أخرى»)، و all = كل الصفوف (للمشاريع الموسومة «أخرى»)
    return { services: all.filter((x) => !x.is_other), all, ok: true };
  } catch { return { services: fallbackServices, all: fallbackServices, ok: false }; }
}

export async function getSettings() {
  const empty = { hero: null, about: null, email: '', social: { tiktok: company.social.tiktok }, texts: {} };
  if (!hasSupabase) return empty;
  try {
    const { data } = await server().from('site_settings').select('*').eq('id', 1).maybeSingle();
    if (!data) return empty;
    return { hero: publicUrl(data.hero_image_path), about: publicUrl(data.about_image_path), email: data.email || '', social: { tiktok: company.social.tiktok, ...Object.fromEntries(Object.entries(data.social || {}).filter(([, v]) => v)) }, texts: data.texts || {} };
  } catch { return empty; }
}

// كل المشاريع المنشورة مع صورها، مرتبة. الزائر لا يرى المسودات أو المخفي (RLS).
export async function getPublishedProjects() {
  if (!hasSupabase) return { projects: [], ok: false };
  try {
    const { data, error } = await server().from('projects').select('*, project_images(*)').eq('status', 'published').order('sort_order').order('created_at', { ascending: false });
    if (error || !Array.isArray(data)) return { projects: [], ok: false };
    const projects = data.map((p) => ({
      ...p,
      video: p.video_path ? { path: fileUrl('videos', p.video_path) } : p.video_url ? { url: p.video_url } : null,
      images: [...(p.project_images || [])].sort((a, b) => (b.is_cover - a.is_cover) || a.sort_order - b.sort_order)
        .map((i) => ({ id: i.id, src: publicUrl(i.path), thumb: publicUrl(i.thumb_path || i.path), alt_ar: i.alt_ar, alt_en: i.alt_en, kind: i.kind || 'normal' }))
    })).filter((p) => p.images.length);
    return { projects, ok: true };
  } catch { return { projects: [], ok: false }; }
}

const fallbackPlans = plansDefault.map((p, i) => ({ id: `default-${i}`, sort_order: p.sort, name_ar: p.name_ar, name_en: p.name_en, audience_ar: p.audience_ar,
  audience_en: p.audience_en, features_ar: p.features_ar, features_en: p.features_en, highlight: p.highlight }));

export async function getPlans() {
  if (!hasSupabase) return fallbackPlans;
  try {
    const { data, error } = await server().from('maintenance_plans').select('*').eq('published', true).order('sort_order');
    if (error || !Array.isArray(data) || !data.length) return fallbackPlans;
    return data.map((p) => ({ ...p, features_ar: p.features_ar || [], features_en: p.features_en || [] }));
  } catch { return fallbackPlans; }
}

// آراء حقيقية فقط من لوحة التحكم. لا توجد آراء افتراضية أو مختلقة.
export async function getTestimonials() {
  if (!hasSupabase) return [];
  try {
    const { data, error } = await server().from('testimonials').select('*').eq('status', 'published').order('sort_order').order('created_at', { ascending: false });
    return error || !Array.isArray(data) ? [] : data;
  } catch { return []; }
}

export async function getVideos() {
  if (!hasSupabase) return [];
  try {
    const { data, error } = await server().from('videos').select('*').eq('status', 'published').order('sort_order').order('created_at', { ascending: false });
    return error || !Array.isArray(data) ? [] : data;
  } catch { return []; }
}

// ===== محتوى الصفحات القابل للتعديل: القيمة من قاعدة البيانات إن وُجدت وإلا الافتراضية من src/config/content.js =====
export async function getContent() {
  let rows = [];
  if (hasSupabase) { try { const { data } = await server().from('site_content').select('*'); if (Array.isArray(data)) rows = data; } catch {} }
  const map = Object.fromEntries(rows.map((r) => [r.key, r]));
  const c = (key, lang) => {
    const d = CONTENT[key]; const r = map[key];
    const v = lang === 'en' ? (r?.value_en || '') : (r?.value_ar || '');
    return v.trim() ? v : (d ? (lang === 'en' ? d.en : d.ar) : '');
  };
  c.lines = (key, lang) => c(key, lang).split('\n').map((x) => x.trim()).filter(Boolean);
  c.paras = (key, lang) => c(key, lang).split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  c.image = (key) => { const p = map[key]?.value_ar; return p ? publicUrl(p) : null; };
  return c;
}
// ترتيب وإظهار أقسام الصفحة الرئيسية
export async function getSections() {
  const def = HOME_SECTIONS.map(([key], i) => ({ key, visible: true, sort_order: i + 1 }));
  if (!hasSupabase) return def;
  try {
    const { data } = await server().from('site_sections').select('*');
    if (!Array.isArray(data) || !data.length) return def;
    const m = Object.fromEntries(data.map((r) => [r.key, r]));
    return def.map((d) => ({ ...d, ...(m[d.key] ? { visible: !!m[d.key].visible, sort_order: m[d.key].sort_order } : {}) })).sort((a, b) => a.sort_order - b.sort_order);
  } catch { return def; }
}
export async function getPartnersData() {
  const empty = { partners: [], projects: [] };
  if (!hasSupabase) return empty;
  try {
    const db = server();
    const [a, b] = await Promise.all([
      db.from('partners').select('*').order('sort_order').order('created_at'),
      db.from('contract_projects').select('*, contract_project_images(*)').order('sort_order').order('created_at', { ascending: false })]);
    const partners = (Array.isArray(a.data) ? a.data : []).map((p) => ({ ...p, logo: p.logo_path ? publicUrl(p.logo_path) : null }));
    const projects = (Array.isArray(b.data) ? b.data : []).map((p) => ({ ...p, video: p.video_path ? { path: fileUrl('videos', p.video_path) } : p.video_url ? { url: p.video_url } : null,
      images: [...(p.contract_project_images || [])].sort((x, y) => x.sort_order - y.sort_order).map((i) => ({ id: i.id, src: publicUrl(i.path), thumb: publicUrl(i.thumb_path || i.path), alt_ar: i.alt_ar, alt_en: i.alt_en })) }));
    return { partners, projects };
  } catch { return empty; }
}
export async function getCompanyFiles() {
  if (!hasSupabase) return [];
  try {
    const { data } = await server().from('company_files').select('*').order('sort_order').order('created_at', { ascending: false });
    return (Array.isArray(data) ? data : []).map((f) => ({ ...f, url: fileUrl('company-files', f.path) }));
  } catch { return []; }
}

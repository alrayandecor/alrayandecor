#!/usr/bin/env node
// يرتّب ملفات Next.js (App Router) لتنجح على Cloudflare Pages (@cloudflare/next-on-pages):
//  - ملفات 'use client'  : يضع 'use client'; في أول سطر ويحذف أي export const runtime منها
//                           (Next.js يمنع تصدير runtime من مكوّن عميل).
//  - ملفات الخادم         : page / layout / route / not-found ... تحصل على export const runtime = 'edge';
// آمن للتشغيل أكثر من مرة. الاستخدام:  node scripts/fix-edge.mjs        (تعديل)
//                                       node scripts/fix-edge.mjs --check (فحص بدون تعديل، يخرج بكود 1 إن وُجدت مشاكل)
import fs from 'node:fs';
import path from 'node:path';

const CHECK = process.argv.includes('--check');
const ROOTS = ['src/app', 'app'].filter((d) => fs.existsSync(d));
const SEGMENT = /^(page|layout|route|not-found|error|loading|template|default|sitemap|robots|manifest)\.(js|jsx|ts|tsx|mjs)$/;
const RUNTIME_LINE = /^[ \t]*export[ \t]+const[ \t]+runtime[ \t]*=[ \t]*['"`][^'"`\n]*['"`][ \t]*;?[ \t]*\r?$/gm;
const DIRECTIVE_LINE = /^[ \t]*['"](use client|use server)['"][ \t]*;?[ \t]*\r?$/m;

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.next') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p); else yield p;
  }
}

let changed = 0, problems = 0;
for (const root of ROOTS) for (const file of walk(root)) {
  const name = path.basename(file);
  if (!SEGMENT.test(name)) continue;
  const src = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const eol = src.includes('\r\n') ? '\r\n' : '\n';
  const dir = src.match(DIRECTIVE_LINE);
  const isClient = dir?.[1] === 'use client';

  let body = src.replace(RUNTIME_LINE, '');             // احذف أي runtime موجود (سنعيد إضافته عند الحاجة)
  if (dir) body = body.replace(DIRECTIVE_LINE, '');     // احذف التوجيه من مكانه الحالي
  body = body.replace(/^(\s*\r?\n)+/, '');              // أسطر فارغة زائدة في البداية

  const head = [];
  if (dir) head.push(`'${dir[1]}';`);                   // التوجيه دائمًا أول سطر
  if (!isClient && dir?.[1] !== 'use server') head.push(`export const runtime = 'edge';`);
  const out = head.join(eol) + eol + (head.length ? eol : '') + body;

  if (out !== src) {
    problems++;
    if (!CHECK) { fs.writeFileSync(file, out); changed++; }
    console.log(`${CHECK ? 'يحتاج إصلاحًا' : 'تم إصلاح'}: ${file}  [${isClient ? 'client' : dir ? dir[1] : 'server → edge'}]`);
  }
}
console.log(`\n${CHECK ? 'ملفات تحتاج إصلاحًا' : 'ملفات تم تعديلها'}: ${CHECK ? problems : changed}`);
if (CHECK && problems) process.exit(1);

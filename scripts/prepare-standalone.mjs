// تجهيز الخادم المستقل (.next/standalone) بعد البناء
// بديل متوافق مع ويندوز ولينكس عن أوامر cp في package.json
//
// وضعان:
//   node scripts/prepare-standalone.mjs           (وضع الويب: نسخ الملفات الثابتة فقط)
//   node scripts/prepare-standalone.mjs --desktop (وضع سطح المكتب: إعادة تسمية
//        node_modules → server_modules + استبدال الروابط الرمزية + تنظيف المصادر)
//
// سبب إعادة التسمية في وضع سطح المكتب: electron-builder يتجاهل أي مجلد اسمه
// node_modules عند نسخ extraResources، لذا نعيد التسمية ونمرر المسار عبر
// NODE_PATH عند تشغيل الخادم من داخل التطبيق.

import { cpSync, existsSync, rmSync, renameSync, readdirSync, readlinkSync, lstatSync } from 'fs';
import path from 'path';

const root = process.cwd();
const standalone = path.join(root, '.next', 'standalone');
const desktopMode = process.argv.includes('--desktop');

if (!existsSync(standalone)) {
  console.error('خطأ: مجلد .next/standalone غير موجود. شغّل "next build" أولاً.');
  process.exit(1);
}

// 1) نسخ الملفات الثابتة
const staticSrc = path.join(root, '.next', 'static');
const staticDest = path.join(standalone, '.next', 'static');
if (existsSync(staticSrc)) {
  cpSync(staticSrc, staticDest, { recursive: true });
  console.log('تم نسخ .next/static');
}

// 2) نسخ المجلد العام
const publicSrc = path.join(root, 'public');
const publicDest = path.join(standalone, 'public');
if (existsSync(publicSrc)) {
  cpSync(publicSrc, publicDest, { recursive: true });
  console.log('تم نسخ public');
}

// 3) إعادة تسمية node_modules (وضع سطح المكتب فقط)
const nmDir = path.join(standalone, 'node_modules');
const smDir = path.join(standalone, 'server_modules');
let modulesDirName = 'node_modules';

if (desktopMode) {
  if (existsSync(nmDir)) {
    if (existsSync(smDir)) rmSync(smDir, { recursive: true, force: true });
    renameSync(nmDir, smDir);
    console.log('تمت إعادة تسمية node_modules إلى server_modules');
  } else if (existsSync(smDir)) {
    console.log('server_modules موجودة مسبقًا');
  } else {
    console.error('خطأ: node_modules غير موجود في standalone');
    process.exit(1);
  }
  modulesDirName = 'server_modules';
} else if (!existsSync(nmDir)) {
  if (existsSync(smDir)) {
    // حُضّر المجلد سابقًا لوضع سطح المكتب — نعيد التسمية لوضع الويب
    renameSync(smDir, nmDir);
    console.log('تمت إعادة تسمية server_modules إلى node_modules (وضع الويب)');
  } else {
    console.error('خطأ: node_modules غير موجود في standalone');
    process.exit(1);
  }
}

const modulesDir = path.join(standalone, modulesDirName);

// 4) ضمان وجود عميل Prisma ومحركات الاستعلام في الخادم المستقل
// (أحيانًا لا يتتبعها Next بالكامل لأنها تُحمّل ديناميكيًا)
const prismaClientSrc = path.join(root, 'node_modules', '.prisma', 'client');
const prismaClientDest = path.join(modulesDir, '.prisma', 'client');
if (existsSync(prismaClientSrc)) {
  cpSync(prismaClientSrc, prismaClientDest, { recursive: true });
  console.log('تم ضمان وجود عميل Prisma ومحركاته');
}

const atClientSrc = path.join(root, 'node_modules', '@prisma', 'client');
const atClientDest = path.join(modulesDir, '@prisma', 'client');
if (existsSync(atClientSrc)) {
  cpSync(atClientSrc, atClientDest, { recursive: true });
  console.log('تم ضمان وجود حزمة @prisma/client');
}

if (desktopMode) {
  // 5) استبدال الروابط الرمزية بمجلدات حقيقية
  // Turbopack ينشئ أسماء مستعارة للوحدات الخارجية (مثل @prisma/client-<hash>)
  // كروابط رمزية تشير إلى node_modules — وهذه تنكسر بعد إعادة التسمية،
  // كما أن electron-builder لا يحافظ عليها عند النسخ. الحل: نسخ المحتوى الفعلي.
  function collectSymlinks(dir, acc = []) {
    for (const entry of readdirSync(dir)) {
      if (entry === modulesDirName) continue; // شجرة ضخمة بلا روابط (تم فحصها)
      const p = path.join(dir, entry);
      let st;
      try {
        st = lstatSync(p);
      } catch {
        continue;
      }
      if (st.isSymbolicLink()) acc.push(p);
      else if (st.isDirectory()) collectSymlinks(p, acc);
    }
    return acc;
  }

  for (const link of collectSymlinks(standalone)) {
    const target = readlinkSync(link);
    let resolved = path.resolve(path.dirname(link), target);
    if (!existsSync(resolved)) {
      // بعد إعادة التسمية: node_modules → server_modules
      const mapped = resolved
        .split(path.sep)
        .map((s) => (s === 'node_modules' ? 'server_modules' : s))
        .join(path.sep);
      if (existsSync(mapped)) {
        resolved = mapped;
      } else {
        console.warn('تحذير: تعذر تحويل رابط رمزي:', link, '->', target);
        continue;
      }
    }
    rmSync(link);
    cpSync(resolved, link, { recursive: true, dereference: true });
    console.log('تم استبدال الرابط الرمزي:', path.relative(root, link), '→', path.relative(root, resolved));
  }

  // 6) إزالة ملفات المصدر غير اللازمة وقت التشغيل من نسخة الخادم (تصغير حجم الحزمة)
  // الكود المترجَم موجود في .next/server — هذه المجلدات لا يحتاجها الخادم
  const removable = [
    'src',
    'electron',
    'desktop',
    'scripts',
    '.github',
    'resources-template',
    'README.md',
    'README-DESKTOP.md',
    'CHANGES-DESKTOP.md',
    'eslint.config.mjs',
    'tsconfig.json',
    'tailwind.config.ts',
    'postcss.config.mjs',
    'components.json',
    'next.config.ts',
    'electron-builder.yml',
    'electron-builder.linux.yml',
    'bun.lock',
    'dev.log',
    'server.log',
  ];
  for (const item of removable) {
    const p = path.join(standalone, item);
    if (existsSync(p)) {
      rmSync(p, { recursive: true, force: true });
    }
  }
  console.log('تم تنظيف ملفات المصدر من standalone');
}

console.log('تم تجهيز مجلد standalone بنجاح' + (desktopMode ? ' (وضع سطح المكتب)' : ''));

// تجهيز متطلبات نسخة سطح المكتب قبل البناء:
// 1) توليد عميل Prisma (مع محركات windows/linux)
// 2) إنشاء قاعدة بيانات SQLite فارغة (resources-template/blank.db)
// يعمل على ويندوز ولينكس وماك وبأي مدير حزم (npm / bun)
import { spawnSync } from 'child_process';
import { mkdirSync, existsSync, copyFileSync, rmSync } from 'fs';
import path from 'path';

const root = process.cwd();
const isWin = process.platform === 'win32';
const prismaBin = path.join('node_modules', '.bin', isWin ? 'prisma.cmd' : 'prisma');
const blankDir = path.join(root, 'resources-template');
const blankDb = path.join(blankDir, 'blank.db');

function run(cmd, args, env = {}) {
  const result = spawnSync(cmd, args, {
    stdio: 'inherit',
    shell: isWin,
    cwd: root,
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) {
    console.error(`فشل تنفيذ: ${cmd} ${args.join(' ')}`);
    process.exit(result.status ?? 1);
  }
}

// 1) توليد عميل Prisma
console.log('→ توليد عميل Prisma (مع محرك windows)...');
run(prismaBin, ['generate']);

// 2) إنشاء قاعدة بيانات فارغة عبر db push على ملف مؤقت
console.log('→ إنشاء قاعدة البيانات الفارغة resources-template/blank.db ...');
mkdirSync(blankDir, { recursive: true });

// نولّد في ملف مؤقت أولًا ثم ننقله، لأن prisma قد يرفض الكتابة فوق ملف قائم
const tmpDb = path.join(blankDir, 'blank.tmp.db');
if (existsSync(tmpDb)) rmSync(tmpDb);
if (existsSync(blankDb)) rmSync(blankDb);

run(prismaBin, ['db', 'push', '--skip-generate'], {
  DATABASE_URL: 'file:' + tmpDb.replace(/\\/g, '/'),
});

if (!existsSync(tmpDb)) {
  console.error('خطأ: لم يتم إنشاء ملف قاعدة البيانات');
  process.exit(1);
}
copyFileSync(tmpDb, blankDb);
rmSync(tmpDb);

console.log('✓ اكتمل تجهيز متطلبات سطح المكتب');

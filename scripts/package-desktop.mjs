// تغليف تطبيق سطح المكتب عبر electron-builder من مجلد تجميع معزول
//
// لماذا مجلد معزول؟
// electron-builder يجمع تبعيات production من أقرب package.json أعلى مجلد التطبيق،
// وبما أن تطبيق Electron (desktop/) لا يحتاج أي تبعيات خارجية (الخادم يحمل نسخته
// الخاصة في app-server/server_modules)، فإن التغليف من جذر المشروع يضم ~900MB
// من node_modules داخل asar بلا فائدة. الحل: نسخ ملفات التطبيق إلى مجلد مؤقت
// نظيف خارج المشروع (التطبيق نفسه في جذر المجلد كالمعتاد في مشاريع Electron)
// ثم التغليف منه.
//
// الاستخدام:
//   node scripts/package-desktop.mjs --win     (مثبّت NSIS + نسخة محمولة — يعمل على ويندوز ولينكس وماك)
//   node scripts/package-desktop.mjs --linux   (نسخة dir للاختبار المحلي على لينكس فقط)

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync, readdirSync, statSync, readFileSync } from 'fs';
import { spawnSync } from 'child_process';
import path from 'path';
import os from 'os';

const root = process.cwd();
const platform = process.argv.includes('--linux') ? 'linux' : 'win';

// مدخلات البناء المطلوبة
const standaloneDir = path.join(root, '.next', 'standalone');
const desktopDir = path.join(root, 'desktop');
const blankDb = path.join(root, 'resources-template', 'blank.db');
const builderCli = path.join(root, 'node_modules', 'electron-builder', 'cli.js');
const outputDir = path.join(root, 'release');

// إصدار Electron من المشروع (المجلد المعزول لا يحتوي node_modules)
const electronVersion = JSON.parse(
  readFileSync(path.join(root, 'node_modules', 'electron', 'package.json'), 'utf8')
).version;

for (const required of [path.join(standaloneDir, 'server.js'), blankDb, builderCli]) {
  if (!existsSync(required)) {
    const hint =
      required === builderCli
        ? 'شغّل: bun install'
        : 'شغّل أولاً: bun run desktop:prepare && bun run build';
    console.error(`خطأ: ${required} غير موجود.\n${hint}`);
    process.exit(1);
  }
}

// التأكد أن standalone حُضّر بوضع سطح المكتب (server_modules وليس node_modules)
if (
  existsSync(path.join(standaloneDir, 'node_modules')) &&
  !existsSync(path.join(standaloneDir, 'server_modules'))
) {
  console.error(
    'خطأ: standalone غير مهيأ لسطح المكتب (يوجد node_modules).\n' +
      'شغّل: node scripts/prepare-standalone.mjs --desktop'
  );
  process.exit(1);
}
if (!existsSync(path.join(standaloneDir, 'server_modules'))) {
  console.error('خطأ: server_modules غير موجودة في standalone.');
  process.exit(1);
}

// ترقيع تلقائي للبناء على لينكس/ماك بدون wine:
// electron-builder يشغّل المثبّت المبني جزئيًا عبر wine لاستخراج ملف إلغاء التثبيت
// (آلية WriteUninstaller لا تعمل إلا وقت التشغيل). لكن الكود يتضمن بديلًا نقيًا
// (UninstallerReader — محلّل PE بجافاسكربت) طُوِّر لمستخدمي ماك كاتالينا حيث wine
// معطّل. نفعّل هذا البديل على أي نظام غير ويندوز، فينتج مثبّت كاملًا (بالأيقونة
// وبيانات الإصدار) دون الحاجة لـ wine إطلاقًا. الترقيع idempotent ويُعاد تطبيقه
// تلقائيًا بعد كل bun install.
if (platform === 'win' && process.platform !== 'win32') {
  const nsisTarget = path.join(
    root, 'node_modules', 'app-builder-lib', 'out', 'targets', 'nsis', 'NsisTarget.js'
  );
  if (existsSync(nsisTarget)) {
    const original = 'if ((0, macosVersion_1.isMacOsCatalina)()) {';
    const patched = 'if (process.platform !== "win32") {';
    let code = readFileSync(nsisTarget, 'utf8');
    if (code.includes(original)) {
      code = code.replace(original, patched);
      writeFileSync(nsisTarget, code, 'utf8');
      console.log('→ طُبّق ترقيع التغليف بدون wine (UninstallerReader النقي)');
    } else if (code.includes(patched)) {
      console.log('→ ترقيع التغليف بدون wine مطبّق مسبقًا');
    } else {
      console.warn('تحذير: تعذر العثور على موضع الترقيع في NsisTarget.js — قد يطلب wine.');
    }
  }
}

// مجلد التجميع المعزول (خارج المشروع حتى لا يجد electron-builder تبعيات الجذر)
const staging = path.join(os.tmpdir(), 'electricity-audit-desktop-build');
rmSync(staging, { recursive: true, force: true });
mkdirSync(staging, { recursive: true });

console.log('→ تجهيز مجلد التجميع:', staging);

// 1) نسخ ملفات تطبيق Electron إلى جذر مجلد التجميع (بدون node_modules)
for (const entry of readdirSync(desktopDir)) {
  if (entry === 'node_modules') continue;
  const src = path.join(desktopDir, entry);
  const dest = path.join(staging, entry);
  if (statSync(src).isDirectory()) {
    cpSync(src, dest, { recursive: true });
  } else {
    cpSync(src, dest);
  }
}

// 2) نسخ الخادم المستقل وقاعدة البيانات الفارغة
console.log('→ نسخ الخادم المستقل (قد يستغرق دقيقة)...');
cpSync(standaloneDir, path.join(staging, 'app-server'), { recursive: true });
cpSync(blankDb, path.join(staging, 'blank.db'));

// 3) توليد إعدادات electron-builder الخاصة بالمجلد المعزول
const isLinux = platform === 'linux';
const config = `# مُولّد آليًا من scripts/package-desktop.mjs — لا تحرر هذا الملف
appId: com.abdulizizh.electricityaudit
productName: تدقيق الكهرباء
executableName: ElectricityAudit
copyright: Copyright © 2025 abdulizizh
electronVersion: ${JSON.stringify(electronVersion)}

directories:
  output: ${JSON.stringify(outputDir)}
  buildResources: icons

files:
  - main.cjs
  - preload.cjs
  - icons/**/*

asar: true

extraResources:
  - from: app-server
    to: app-server
  - from: blank.db
    to: blank.db

${isLinux ? 'linux:\n  target:\n    - target: dir\n      arch:\n        - x64\n' : ''}win:
  icon: icons/icon.ico
  target:
    - target: nsis
      arch:
        - x64
    - target: portable
      arch:
        - x64

nsis:
  oneClick: false
  perMachine: false
  allowElevation: true
  allowToChangeInstallationDirectory: true
  createDesktopShortcut: true
  createStartMenuShortcut: true
  shortcutName: تدقيق الكهرباء
  installerIcon: icons/icon.ico
  uninstallerIcon: icons/icon.ico
  installerHeaderIcon: icons/icon.ico
  artifactName: ElectricityAudit-Setup-\${version}.\${ext}
  deleteAppDataOnUninstall: false

portable:
  artifactName: ElectricityAudit-Portable-\${version}.\${ext}
`;

writeFileSync(path.join(staging, 'electron-builder.yml'), config, 'utf8');

// 4) تشغيل electron-builder من مجلد التجميع
console.log(`→ بدء التغليف (${platform})...`);
const result = spawnSync(process.execPath, [builderCli, `--${platform}`], {
  cwd: staging,
  stdio: 'inherit',
  env: { ...process.env },
});

if (result.status !== 0) {
  console.error('فشل التغليف برمز:', result.status);
  process.exit(result.status ?? 1);
}

console.log('✓ اكتمل التغليف — المخرجات في:', outputDir);

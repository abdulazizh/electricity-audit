# سجل تعديلات التحويل إلى تطبيق سطح المكتب

هذا الملف يوثّق كل ما تغيّر في المشروع الأصلي لتحويله إلى تطبيق سطح مكتب (Electron) مع بقاء نسخة الويب تعمل كما هي.

## ملفات جديدة

| الملف | الوظيفة |
|---|---|
| `desktop/main.cjs` | العملية الرئيسية لـ Electron: تشغيل خادم Next المستقل كعملية فرعية على 127.0.0.1 بمنفذ عشوائي، إنشاء قاعدة البيانات في AppData عند أول تشغيل، النافذة والقوائم العربية، حوار فتح الملفات، حوار حفظ التصديرات، إعادة تشغيل الخادم تلقائيًا عند تعطله، ومثيل واحد للتطبيق |
| `desktop/preload.cjs` | جسر contextIsolation يكشف `window.electronAPI` (فتح ملفات، معلومات التطبيق) |
| `desktop/package.json` | حزمة تطبيق Electron مستقلة بلا تبعيات (لتجنب تضخيم asar) |
| `desktop/icons/` | أيقونة البرق (ico متعدد الأحجام + png) |
| `src/lib/file-input.ts` | أداة موحدة لقراءة الملف من FormData: مرفوع (`file`) أو مسار مباشر (`filePath` — لسطح المكتب فقط) |
| `scripts/prepare-desktop.mjs` | توليد عميل Prisma بمحركات native+windows وإنشاء `resources-template/blank.db` |
| `scripts/prepare-standalone.mjs` | تجهيز standalone بعد البناء: نسخ static/public/Prisma، وفي وضع `--desktop`: إعادة تسمية node_modules→server_modules واستبدال روابط Turbopack الرمزية وتنظيف المصادر |
| `scripts/package-desktop.mjs` | التغليف من مجلد معزول في tmp (يولّد إعدادات electron-builder تلقائيًا): مثبّت NSIS + نسخة محمولة x64. يعمل على ويندوز ولينكس وماك (ترقيع تلقائي بلا wine — انظر القرار 6) |
| `scripts/make-icons.py` | توليد الأيقونات بـ Python/Pillow |
| `.github/workflows/build-desktop.yml` | بناء تلقائي لويندوز عبر GitHub Actions: رفع الملفات كـ Artifacts، وإنشاء **Release** تلقائي مع بصمات SHA-256 عند دفع وسم `v*` |
| `README-DESKTOP.md` | دليل الاستخدام والبناء الكامل |

## ملفات معدّلة

| الملف | التعديل |
|---|---|
| `package.json` | الاسم والوصف ومنتج الاسم، `"main": "desktop/main.cjs"`، أوامر جديدة: `desktop:dev` / `desktop:run` / `desktop:prepare` / `desktop:dist` / `desktop:dist:linux` / `icons`، وأمر `build` أصبح عبر سكربت متوافق مع ويندوز. أُضيف `electron` و`electron-builder` كتبعيات تطوير |
| `prisma/schema.prisma` | `binaryTargets = ["native", "windows", "linux-musl-openssl-3.0.x"]` ليضمّن محرك استعلام ويندوز في الحزمة |
| `src/app/api/import/route.ts` | استخدام `resolveFormFile` (رفع أو مسار مباشر)، مجلد الرفع من `AUDIT_UPLOADS_DIR` بدل `process.cwd()/uploads` |
| `src/app/api/preview-mdb/route.ts` | مثل أعلاه |
| `src/app/api/list-tables/route.ts` | مثل أعلاه |
| `src/app/page.tsx` | نوع `ImportFile` (ملف مرفوع أو مسار قرص)، دالة `appendFileToForm`، كشف `electronAPI` بأمان، دالة `handleNativeOpen`، زر 📂 "فتح" بجانب كل زر رفع (يظهر في سطح المكتب فقط)، استقبال Ctrl+O من القائمة |
| `src/app/layout.tsx` | العنوان "تدقيق الكهرباء" وأيقونة محلية `/icon.png` بدل رابط خارجي |
| `public/icon.png` | أيقونة الواجهة (جديدة) |
| `.gitignore` | إزالة بقايا تعارض الدمج، وإضافة `release/` و`resources-template/` |

## قرارات تقنية مهمة (ولماذا)

1. **التغليف من مجلد معزول**: electron-builder يضمّن تبعيات production من أقرب package.json، وكان سيحشر ~900MB من node_modules داخل asar بلا فائدة. الحل: نسخ ملفات التطبيق الصغيرة إلى مجلد tmp نظيف والتغليف منه (نتيجة: asar = 60KB).
2. **إعادة تسمية node_modules إلى server_modules**: electron-builder يتجاهل أي مجلد اسمه node_modules عند نسخ extraResources — لذا يُعاد التسمية وقت البناء ويُمرر المسار للخادم عبر NODE_PATH. (وضع الويب لا يتأثر: إعادة التسمية تحدث فقط مع `--desktop`).
3. **استبدال روابط Turbopack الرمزية**: Next/Turbopack ينشئ أسماء مستعارة مثل `@prisma/client-<hash>` كروابط رمزية إلى node_modules — تنكسر بعد إعادة التسمية ولا تُنقل بأمان عبر electron-builder، فتُستبدل بمجلدات حقيقية وقت البناء.
4. **قاعدة البيانات في AppData**: تُنسخ من `blank.db` مضمّنة في الموارد عند أول تشغيل، فلا مشاكل صلاحيات كتابة في مجلد Program Files.
5. **الخادم كعملية فرعية بوضع Node** (`ELECTRON_RUN_AS_NODE`): يتيح تشغيل خادم Next كامل داخل تطبيق Electron دون أي تعديل على بنية التطبيق الأصلية.
6. **إنتاج exe بدون wine على لينكس/ماك**: electron-builder يشغّل المثبّت المبني جزئيًا عبر wine لاستخراج ملف إلغاء التثبيت (آلية WriteUninstaller لا تعمل إلا وقت التشغيل). الحل: `package-desktop.mjs` يطبّق ترقيعًا صغيرًا (idempotent يعاد تلقائيًا بعد كل تثبيت تبعيات) يفعّل `UninstallerReader` — المحلّل النقي المدمج في electron-builder والمخصص أصلًا لماك كاتالينا — فيتم استخراج إلغاء التثبيت بجافاسكربت خالص. النتيجة: مثبّت كامل بالأيقونة وبيانات الإصدار من أي نظام، دون تثبيت wine.

## ما لم يتغير

- كل وظائف التطبيق الأصلية (استيراد، تدقيق، تصدير، إحصائيات...) كما هي.
- نسخة الويب: `bun run build && bun run start` تعمل كما قبل بنفس السلوك.
- قاعدة بيانات التطوير المحلية `db/custom.db` ومسار `DATABASE_URL` في `.env` كما هي للويب.

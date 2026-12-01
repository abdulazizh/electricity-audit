import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

/**
 * قراءة ملف من نموذج FormData بطريقتين:
 * 1. ملف مرفوع (upload) — الحقل "file" من نوع File
 * 2. مسار مباشر من القرص — الحقل "filePath" (يُستخدم في نسخة سطح المكتب فقط)
 *
 * ملاحظة أمنية: قراءة المسارات المباشرة مسموحة فقط عندما يعمل الخادم داخل
 * تطبيق سطح المكتب (متغير البيئة ELECTRON_APP=1) ولا يمكن الوصول إليها من خارج الجهاز.
 */

export interface ResolvedInputFile {
  buffer: Buffer;
  name: string;
  size: number;
  /** المسار الأصلي على القرص إن كان الملف مفتوحًا مباشرة (نسخة سطح المكتب) */
  sourcePath?: string;
}

const isDesktopApp = () => process.env.ELECTRON_APP === '1';

export async function resolveFormFile(formData: FormData): Promise<ResolvedInputFile | null> {
  // 1) مسار مباشر من القرص (نسخة سطح المكتب)
  const filePath = formData.get('filePath');
  if (typeof filePath === 'string' && filePath.length > 0) {
    if (!isDesktopApp()) {
      throw new Error('قراءة الملفات من المسار المباشر متاحة فقط في نسخة سطح المكتب');
    }
    if (!existsSync(filePath)) {
      throw new Error('الملف غير موجود في المسار المحدد: ' + filePath);
    }
    const buffer = await readFile(filePath);
    const name =
      (formData.get('fileName') as string | null) || path.basename(filePath);
    return { buffer, name, size: buffer.length, sourcePath: filePath };
  }

  // 2) ملف مرفوع عبر المتصفح
  const file = formData.get('file');
  if (file && typeof file === 'object' && 'arrayBuffer' in file) {
    const buffer = Buffer.from(await (file as File).arrayBuffer());
    return { buffer, name: (file as File).name, size: (file as File).size };
  }

  return null;
}

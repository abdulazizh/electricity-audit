import { NextRequest, NextResponse } from 'next/server';
import MDBReader from 'mdb-reader';
import { resolveFormFile } from '@/lib/file-input';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    // الملف: إما مرفوع (upload) أو مسار مباشر من القرص (نسخة سطح المكتب)
    const resolved = await resolveFormFile(formData);
    if (!resolved) {
      return NextResponse.json({ success: false, error: 'لم يتم رفع أي ملف' }, { status: 400 });
    }

    const fileName = resolved.name.toLowerCase();
    if (!fileName.endsWith('.mdb') && !fileName.endsWith('.accdb')) {
      return NextResponse.json({ success: false, error: 'الملف يجب أن يكون من نوع .mdb أو .accdb' }, { status: 400 });
    }

    // كلمة مرور اختيارية لملفات Access المشفرة
    const password = (formData.get('password') as string | null)?.trim() || undefined;

    const buffer = resolved.buffer;

    let mdbReader: MDBReader;
    try {
      mdbReader = new MDBReader(buffer, password ? { password } : undefined);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return NextResponse.json({
        success: false,
        error: password
          ? `تعذّر فتح قاعدة البيانات بكلمة المرور المدخلة — تأكد من صحتها. (${msg})`
          : `تعذّر فتح قاعدة البيانات — إن كانت محمية بكلمة مرور فاكتبها في حقل «كلمة المرور» ثم أعد المحاولة. (${msg})`
      }, { status: 400 });
    }
    const tableNames = mdbReader.getTableNames();

    const tables: { name: string; rowCount: number; columns: string[]; detectedType: string | null }[] = [];

    for (const tableName of tableNames) {
      try {
        const table = mdbReader.getTable(tableName);
        const data = table.getData() as Record<string, unknown>[];

        if (data.length > 0) {
          const columns = Object.keys(data[0]);
          const detectedType = detectTableType(tableName);

          tables.push({
            name: tableName,
            rowCount: data.length,
            columns: columns.slice(0, 20), // أول 20 عمود فقط
            detectedType
          });
        }
      } catch (e) {
        console.error(`خطأ في قراءة جدول ${tableName}:`, e);
      }
    }

    return NextResponse.json({
      success: true,
      fileName: resolved.name,
      fileSize: resolved.size,
      tables
    });

  } catch (error) {
    console.error('خطأ في معاينة الملف:', error);
    return NextResponse.json({
      success: false,
      error: 'حدث خطأ أثناء قراءة الملف: ' + (error instanceof Error ? error.message : 'خطأ غير معروف')
    }, { status: 500 });
  }
}

function detectTableType(tableName: string): string | null {
  const name = tableName.toLowerCase();
  if (name.includes('master')) return 'master';
  if (name.includes('input')) return 'input';
  if (name.includes('output')) return 'output';
  if (name.includes('cobill')) return 'cobill';
  if (name.includes('custtype')) return 'custtype';
  if (name.includes('codrem')) return 'codrem';
  return null;
}

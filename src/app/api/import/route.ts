import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/db';
import * as xlsx from 'xlsx';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import MDBReader from 'mdb-reader';
import { resolveFormFile } from '@/lib/file-input';

// زيادة حجم الجسم المسموح به للرفع
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// ==== إعدادات الكتابة الدفعية (تحسين السرعة) ====
// حجم الدفعة الواحدة عند استخدام createMany (جداول بلا قيد تفرد)
const BATCH_SIZE = 1000;
// حجم دفعة upsert داخل معاملة واحدة (جدول master)
const UPSERT_BATCH = 250;
// مهلة المعاملة الواحدة (ملي ثانية) — تكفي لدفعات كبيرة
const TX_TIMEOUT = 300_000;

type Row = Record<string, unknown>;

// دالة تنسيق التاريخ
function formatDate(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    return value.toISOString().split('T')[0];
  }
  return String(value);
}

// دالة تنسيق الأرقام
function toInt(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return isNaN(num) ? null : Math.round(num);
}

function toFloat(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return isNaN(num) ? null : num;
}

// فتح قاعدة بيانات Access مع دعم كلمة المرور ورسائل خطأ واضحة
function openMdbReader(buffer: Buffer, password?: string): MDBReader {
  try {
    const reader = new MDBReader(buffer, password ? { password } : undefined);
    // فحص مبكر: يكشف التشفير/التلف فورًا برسالة واضحة بدل فشل لاحق غامض
    reader.getTableNames();
    return reader;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (password) {
      throw new Error(`تعذّر فتح قاعدة البيانات بكلمة المرور المدخلة — تأكد من صحتها. (${msg})`);
    }
    throw new Error(
      `تعذّر فتح قاعدة البيانات — إن كانت محمية بكلمة مرور فاكتبها في حقل «كلمة المرور» أعلى قسم الرفع ثم أعد المحاولة. (${msg})`
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const tableType = formData.get('tableType') as string;

    if (!tableType) {
      return NextResponse.json({ success: false, error: 'نوع الجدول مطلوب' }, { status: 400 });
    }

    // كلمة مرور اختيارية لملفات Access المشفرة
    const password = (formData.get('password') as string | null)?.trim() || undefined;

    // الملف: إما مرفوع (upload) أو مسار مباشر من القرص (نسخة سطح المكتب)
    const resolved = await resolveFormFile(formData);
    if (!resolved) {
      return NextResponse.json({ success: false, error: 'لم يتم رفع أي ملف' }, { status: 400 });
    }

    const { buffer, name: originalName, size: fileSize, sourcePath } = resolved;

    // حفظ نسخة من الملفات المرفوعة (أما الملفات المفتوحة من القرص فتبقى في مكانها)
    if (!sourcePath) {
      const uploadDir = process.env.AUDIT_UPLOADS_DIR || path.join(process.cwd(), 'uploads');
      if (!existsSync(uploadDir)) {
        await mkdir(uploadDir, { recursive: true });
      }
      const savePath = path.join(uploadDir, `${Date.now()}_${originalName}`);
      await writeFile(savePath, buffer);
    }

    const startedAt = Date.now();
    let recordCount = 0;
    const fileName = originalName.toLowerCase();

    // إذا كان ملف Access
    if (fileName.endsWith('.mdb') || fileName.endsWith('.accdb')) {
      recordCount = await importAccessFile(buffer, tableType, password);
    } else {
      // قراءة ملف Excel/CSV
      const workbook = xlsx.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = xlsx.utils.sheet_to_json(worksheet) as Row[];

      if (jsonData.length === 0) {
        return NextResponse.json({ success: false, error: 'الملف فارغ' }, { status: 400 });
      }

      recordCount = await importTable(jsonData, tableType);
    }

    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);

    // تسجيل الملف المستورد
    await prisma.importedFile.create({
      data: {
        fileName: originalName,
        fileSize: fileSize,
        fileType: fileName.endsWith('.mdb') || fileName.endsWith('.accdb') ? 'access' : 'excel',
        tableType,
        recordCount
      }
    });

    return NextResponse.json({
      success: true,
      message: `تم استيراد ${recordCount.toLocaleString('ar-SA')} سجل من "${originalName}" في ${elapsed} ثانية`,
      recordCount,
      elapsedSeconds: Number(elapsed)
    });

  } catch (error) {
    console.error('خطأ في الاستيراد:', error);
    return NextResponse.json({
      success: false,
      error: 'حدث خطأ أثناء الاستيراد: ' + (error instanceof Error ? error.message : 'خطأ غير معروف')
    }, { status: 500 });
  }
}

// استيراد ملف Access (مع دعم كلمة المرور)
async function importAccessFile(buffer: Buffer, tableType: string, password?: string): Promise<number> {
  const mdbReader = openMdbReader(buffer, password);
  let totalRecords = 0;
  const importLog: string[] = [];

  // إذا كان tableType هو 'all' نستورد جميع الجداول (invest_db.mdb)
  if (tableType === 'all') {
    const tables = mdbReader.getTableNames();
    console.log('الجداول المكتشفة:', tables);

    for (const tableName of tables) {
      const tableStart = Date.now();
      try {
        const table = mdbReader.getTable(tableName);
        const data = table.getData() as Row[];

        console.log(`جدول ${tableName}: ${data.length} سجل`);

        if (data.length > 0) {
          const detectedType = detectTableType(tableName);

          if (detectedType) {
            const count = await importTable(data, detectedType);
            const tableElapsed = ((Date.now() - tableStart) / 1000).toFixed(1);
            totalRecords += count;
            importLog.push(`${tableName} (${detectedType}): ${count} سجل في ${tableElapsed} ثانية`);
            console.log(`تم استيراد ${count} سجل من جدول ${tableName} في ${tableElapsed} ثانية`);
          }
        }
      } catch (e) {
        const errorMsg = e instanceof Error ? e.message : String(e);
        console.error(`خطأ في استيراد جدول ${tableName}:`, errorMsg);
        importLog.push(`${tableName}: خطأ - ${errorMsg}`);
      }
    }

    console.log('ملخص الاستيراد:', importLog.join(' | '));
  } else {
    // استيراد جدول محدد (inputz_db.mdb - جدول input فقط)
    const tableNames = mdbReader.getTableNames();
    console.log('الجداول في الملف:', tableNames);

    // البحث عن جدول input
    const targetTable = tableNames.find(t => t.toLowerCase() === 'input' || t.toLowerCase() === tableType.toLowerCase());

    if (targetTable) {
      const table = mdbReader.getTable(targetTable);
      const data = table.getData() as Row[];
      console.log(`جدول ${targetTable}: ${data.length} سجل`);
      totalRecords = await importTable(data, 'input');
    } else {
      console.log(`لم يتم العثور على جدول input. الجداول المتاحة: ${tableNames.join(', ')}`);
    }
  }

  return totalRecords;
}

// تحديد نوع الجدول من اسمه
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

// استيراد جدول
async function importTable(data: Row[], tableType: string): Promise<number> {
  switch (tableType) {
    case 'master':
      return await importMaster(data);
    case 'input':
      return await importInput(data);
    case 'output':
      return await importOutput(data);
    case 'cobill':
      return await importCobill(data);
    case 'custtype':
      return await importCustType(data);
    case 'codrem':
      return await importCodeRem(data);
    default:
      return 0;
  }
}

/**
 * كتابة دفعية عامة:
 * 1) محاولة createMany للدفعة كاملة (أمر INSERT واحد — أسرع بكثير)
 * 2) عند فشل الدفعة (صف تالف مثلًا): إعادة المحاولة صفًا صفًا وتجاهل السيئ فقط
 *    — نفس سلوك الإصدار السابق لكن بسرعة أعلى بكثير للحالة السليمة
 */
async function batchCreate<T>(
  rows: T[],
  many: (chunk: T[]) => Promise<number>,
  single: (row: T) => Promise<unknown>
): Promise<number> {
  let count = 0;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const chunk = rows.slice(i, i + BATCH_SIZE);
    try {
      count += await many(chunk);
    } catch (e) {
      console.error('فشل الدفعة — إعادة المحاولة فرادى:', e instanceof Error ? e.message : e);
      for (const row of chunk) {
        try {
          await single(row);
          count++;
        } catch {
          // تجاهل الصف الفاسد (نفس سلوك الإصدار السابق)
        }
      }
    }
  }
  return count;
}

// استيراد جدول Master (createMany للجديد + upsert دفعي للموجود)
async function importMaster(data: Row[]): Promise<number> {
  // 1) جلب أرقام الحسابات الموجودة مسبقًا (استعلام واحد) للتفريق بين جديد وقديم
  const existing = new Set(
    (await prisma.master.findMany({ select: { accountNo: true } })).map(m => m.accountNo)
  );

  const fresh: Prisma.MasterCreateManyInput[] = [];
  const toUpdate: Prisma.MasterCreateManyInput[] = [];
  for (const row of data) {
    const accountNo = String(row['m_accountno'] || '');
    if (!accountNo) continue;
    const fields = { accountNo, ...masterFields(row) };
    if (existing.has(accountNo)) toUpdate.push(fields);
    else fresh.push(fields);
  }

  let count = 0;

  // 2) الصفوف الجديدة: createMany — أمر INSERT واحد لكل دفعة (أسرع مسار بكثير)
  for (let i = 0; i < fresh.length; i += UPSERT_BATCH) {
    const chunk = fresh.slice(i, i + UPSERT_BATCH);
    try {
      count += (await prisma.master.createMany({ data: chunk })).count;
    } catch {
      // دفعة فاشلة: إعادة المحاولة فرادى (upsert يتعامل مع التكرار داخل الملف نفسه)
      for (const fields of chunk) {
        try {
          await prisma.master.upsert({
            where: { accountNo: fields.accountNo },
            update: fields,
            create: fields,
          });
          count++;
        } catch {
          // تجاهل الصف الفاسد
        }
      }
    }
  }

  // 3) الصفوف الموجودة مسبقًا: upsert بدفعات داخل معاملة واحدة لكل دفعة
  //    (fsync واحد بدل واحد لكل صف)
  for (let i = 0; i < toUpdate.length; i += UPSERT_BATCH) {
    const chunk = toUpdate.slice(i, i + UPSERT_BATCH);
    const ops = chunk.map(fields => () =>
      prisma.master.upsert({
        where: { accountNo: fields.accountNo },
        update: fields,
        create: fields,
      })
    );
    try {
      await prisma.$transaction(ops.map(op => op()), { timeout: TX_TIMEOUT, maxWait: 10_000 });
      count += chunk.length;
    } catch {
      // دفعة فاشلة: إعادة المحاولة فرادى وتجاهل الصفوف السيئة فقط
      for (const op of ops) {
        try {
          await op();
          count++;
        } catch {
          // تجاهل الصف الفاسد
        }
      }
    }
  }

  return count;
}

// حقول جدول Master من صف البيانات
function masterFields(row: Row) {
  return {
    // معلومات الحساب
    oldAccount: toFloat(row['m_oldacount']),
    oldAccountAgg: toFloat(row['m_oldacountagg']),
    accountNoBef: String(row['m_accountnobef'] || ''),
    accountOldCom: String(row['m_account_oldcom'] || ''),

    // الموقع
    region: toInt(row['m_region']),
    sect: toInt(row['m_sect']),
    state: toInt(row['m_state']),
    serial: toFloat(row['m_serial']),
    name: String(row['m_name'] || ''),
    phase: toInt(row['M_PHASE'] || row['m_phase']),
    houseNo: String(row['m_houseno'] || ''),
    address: String(row['m_address'] || ''),
    street: toFloat(row['m_street']),
    streetNo: toFloat(row['m_street_no']),
    houseNo2: String(row['m_house_no2'] || ''),
    address2: String(row['m_address2'] || ''),

    // معلومات المقياس
    meter: toFloat(row['m_meter']),
    meterDate: formatDate(row['m_meterdt']),
    facter: toInt(row['m_facter']),
    oldExch: formatDate(row['M_OLDEXCH']),
    fee: toFloat(row['M_FEE']),

    // معلومات الاشتراك
    outs: toFloat(row['m_outs']),
    cust: toFloat(row['m_cust']),
    custNew: toInt(row['m_custnew']),
    instalNo: toInt(row['m_instalno']),

    // القراءات
    lastRead: toFloat(row['m_lastread']),
    lastDate: formatDate(row['m_lastdt']),
    prevRead: toFloat(row['m_prevread']),
    prevDate: formatDate(row['m_prevdt']),
    billDate: formatDate(row['m_billdte']),
    def: toFloat(row['m_def']),

    // المدفوعات
    payment: toFloat(row['m_payment']),
    payDate: formatDate(row['m_paydt']),

    // معلومات إضافية
    out1517: toFloat(row['m_out1517']),
    badMtr: toFloat(row['m_badmtr']),
    note: String(row['m_note'] || ''),
    prevOuts: toFloat(row['m_prevouts']),

    // الاستهلاك الشهري
    consum1: toInt(row['M_CONSUM1']),
    period1: toInt(row['M_PERIOD1']),
    consum2: toInt(row['M_CONSUM2']),
    period2: toInt(row['M_PERIOD2']),
    consum3: toInt(row['M_CONSUM3']),
    period3: toInt(row['M_PERIOD3']),
    consum4: toInt(row['M_CONSUM4']),
    period4: toInt(row['M_PERIOD4']),
    consum5: toInt(row['M_CONSUM5']),
    period5: toInt(row['M_PERIOD5']),
    consum6: toInt(row['M_CONSUM6']),
    period6: toInt(row['M_PERIOD6']),
    consum7: toInt(row['M_CONSUM7']),
    period7: toInt(row['M_PERIOD7']),
    consum8: toInt(row['M_CONSUM8']),
    period8: toInt(row['M_PERIOD8']),
    consum9: toInt(row['M_CONSUM9']),
    period9: toInt(row['M_PERIOD9']),
    consum10: toInt(row['M_CONSUM10']),
    period10: toInt(row['M_PERIOD10']),
    consum11: toInt(row['M_CONSUM11']),
    period11: toInt(row['M_PERIOD11']),
    consum12: toInt(row['M_CONSUM12']),
    period12: toInt(row['M_PERIOD12']),

    // الديون
    outsBf: toFloat(row['m_outs_bf']),
    outsBef17: toFloat(row['m_outs_bef17']),

    // حقول إضافية
    avgConsum: toInt(row['m_avgconsum']),
    sector: toInt(row['m_sector']),
    overType: toFloat(row['m_overtype']),
    overTypeN: toInt(row['m_overtypen']),
  };
}

// استيراد جدول Input (كتابة دفعية)
async function importInput(data: Row[]): Promise<number> {
  const rows = data.map(row => ({
    accountNo: String(row['i_accountno'] || ''),
    type: toInt(row['I_type']),
    read: toInt(row['I_read']),
    readDate: formatDate(row['I_read_dt']),
    enterDate: formatDate(row['i_enterdte']),
    enterName: String(row['i_entername'] || ''),
    meter: toFloat(row['i_meter']),
    meterOld: toInt(row['i_meter_old']),
    amount: toInt(row['i_amount']),
    custCode: toInt(row['i_custcode']),
    sector: toFloat(row['i_sector']),
    endTime: String(row['i_end_time'] || ''),
  }));
  return batchCreate(
    rows,
    async chunk => (await prisma.input.createMany({ data: chunk })).count,
    row => prisma.input.create({ data: row })
  );
}

// استيراد جدول Output (كتابة دفعية)
async function importOutput(data: Row[]): Promise<number> {
  const rows = data.map(row => ({
    accountNo: String(row['O_accountno'] || ''),
    name: String(row['O_name'] || ''),
    read: toInt(row['O_read']),
    readDate: formatDate(row['O_read_dt']),
    prevRead: toInt(row['O_prevread']),
    prevDate: formatDate(row['O_prevdt']),
    closeRead: toInt(row['O_close_read']),
    codeRemr: toInt(row['O_coderemr']),
    region: toInt(row['o_region']),
    sect: toInt(row['o_sect']),
    type: toInt(row['O_type']),
    serial: toInt(row['O_serial']),
    streetNo: toInt(row['O_streetno']),
    streetName: toInt(row['O_streetname']),
    houseNo: toInt(row['O_houseno']),
    address: String(row['O_address'] || ''),
    meter: toInt(row['O_meter']),
    oldMeter: toFloat(row['O_oldmeter']),
    facter: toInt(row['O_facter']),
    phase: toFloat(row['o_phase']),
    custCode: toInt(row['o_custcode']),
    cust: toInt(row['O_cust']),
    amount: toInt(row['o_amount']),
    amountBef: toInt(row['o_amount_bef']),
    amountAll: toInt(row['o_amount_all']),
    avgConsum: toFloat(row['O_avgconsum']),
    avgDt: formatDate(row['O_avgdt']),
    instalNo: toInt(row['O_instalno']),
    enterName: String(row['O_entername'] || ''),
    enterDate: formatDate(row['O_enterdte']),
    outs: toInt(row['o_outs']),
    sector: toInt(row['o_sector']),
    dailyCon: toInt(row['o_dailycon']),
    priod: toInt(row['o_priod']),
    billDate: formatDate(row['O_billdte']),
    meterType: String(row['o_mtype'] || ''),
  }));
  return batchCreate(
    rows,
    async chunk => (await prisma.output.createMany({ data: chunk })).count,
    row => prisma.output.create({ data: row })
  );
}

// استيراد جدول Cobill (كتابة دفعية)
async function importCobill(data: Row[]): Promise<number> {
  const rows = data.map(row => ({
    accountNo: String(row['B_accountno'] || ''),
    name: String(row['B_name'] || ''),
    serialNo: toInt(row['B_serialno']),
    meterNo: toInt(row['B_meterno']),
    lastRead: toInt(row['B_lastread']),
    lastDate: formatDate(row['B_lastdt']),
    prevRead: toInt(row['B_prevread']),
    prevDate: formatDate(row['B_prevdt']),
    prevOuts: toInt(row['B_prevouts']),
    outs: toInt(row['B_outs']),
    billDate: formatDate(row['b_billdte']),
    avgConsum: toInt(row['B_avgconsum']),
    avgDt: formatDate(row['b_avgdt']),
    facter: toInt(row['b_facter']),
    cust: toInt(row['B_cust']),
    instalNo: toInt(row['b_instalno']),
    sector: toInt(row['b_sector']),
    region: toInt(row['b_region']),
    streetNo: toInt(row['b_streetno']),
    houseNo: String(row['b_houseno'] || ''),
    streetName: toInt(row['b_streetname']),
    address: String(row['B_address'] || ''),
    cons1: toInt(row['B_cons1']),
    conp1: toInt(row['B_conp1']),
    cons2: toInt(row['B_cons2']),
    conp2: toInt(row['B_conp2']),
    cons3: toInt(row['B_cons3']),
    conp3: toInt(row['B_conp3']),
    priod: toInt(row['B_priod']),
    meterType: String(row['b_type'] || ''),
  }));
  return batchCreate(
    rows,
    async chunk => (await prisma.cobill.createMany({ data: chunk })).count,
    row => prisma.cobill.create({ data: row })
  );
}

// استيراد جدول CustType (كتابة دفعية مع تجاهل المكرر)
async function importCustType(data: Row[]): Promise<number> {
  const rows = data.map(row => ({
    code: toInt(row['c_custcode']) || 0,
    desc: String(row['c_custdesc'] || ''),
  }));
  return batchCreate(
    rows,
    async chunk => (await prisma.custType.createMany({ data: chunk })).count,
    row => prisma.custType.create({ data: row })
  );
}

// استيراد جدول CodeRem (كتابة دفعية مع تجاهل المكرر)
async function importCodeRem(data: Row[]): Promise<number> {
  const rows = data.map(row => ({
    code: toInt(row['code']) || 0,
    desc: String(row['desc'] || ''),
  }));
  return batchCreate(
    rows,
    async chunk => (await prisma.codeRem.createMany({ data: chunk })).count,
    row => prisma.codeRem.create({ data: row })
  );
}

// جلب إحصائيات
export async function GET() {
  try {
    const stats = {
      master: await prisma.master.count(),
      input: await prisma.input.count(),
      output: await prisma.output.count(),
      cobill: await prisma.cobill.count(),
      custType: await prisma.custType.count(),
      codeRem: await prisma.codeRem.count(),
      auditRecords: await prisma.auditRecord.count(),
    };

    const files = await prisma.importedFile.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20
    });

    return NextResponse.json({ success: true, stats, files });
  } catch (error) {
    console.error('خطأ في GET:', error);
    return NextResponse.json({ success: false, error: 'خطأ في جلب الإحصائيات: ' + (error instanceof Error ? error.message : '') }, { status: 500 });
  }
}

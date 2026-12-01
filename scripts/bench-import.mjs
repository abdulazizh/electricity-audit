// قياس أداء الاستيراد: الطريقة القديمة (صف-بصف) مقابل الجديدة (دفعات)
// الاستخدام: DATABASE_URL="file:./db/bench.db" node scripts/bench-import.mjs
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({ log: ['error'] });

const N_INPUT = 10_000;   // صفوف جدول input للتجربة
const N_MASTER = 3_000;   // صفوف جدول master للتجربة (upsert أبطأ)
const BATCH = 1000;
const UPSERT_BATCH = 250;
const TX_TIMEOUT = 300_000;

const pad = (n) => String(n).padStart(2, ' ');
const sec = (ms) => (ms / 1000).toFixed(2) + 's';

function fakeInputRows(n) {
  return Array.from({ length: n }, (_, i) => ({
    accountNo: 'B' + (100000 + i),
    type: (i % 5) + 1,
    read: 1000 + i,
    readDate: '2026-01-15',
    enterDate: '2026-01-20',
    enterName: 'موظف ' + (i % 12),
    meter: 1000 + (i % 700),
    meterOld: 900 + (i % 700),
    amount: 5 + (i % 40),
    custCode: (i % 8) + 1,
    sector: (i % 15) + 1,
    endTime: '12:30',
  }));
}

function fakeMasterRows(n) {
  return Array.from({ length: n }, (_, i) => ({
    accountNo: 'M' + (200000 + i),
    name: 'مشترك تجريبي ' + i,
    region: (i % 20) + 1,
    sect: (i % 9) + 1,
    state: (i % 4) + 1,
    serial: 1000 + i,
    meter: 5000 + (i % 900),
    lastRead: 3000 + i,
    prevRead: 2900 + i,
    payment: (i % 100) * 250,
    outs: (i % 50) * 500,
  }));
}

// ==== الطريقة القديمة: create واحد لكل صف ====
async function oldInsertInput(rows) {
  let count = 0;
  for (const row of rows) {
    try { await prisma.input.create({ data: row }); count++; } catch { }
  }
  return count;
}

// ==== الطريقة الجديدة: createMany بدفعات ====
async function newInsertInput(rows) {
  let count = 0;
  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH);
    try {
      count += (await prisma.input.createMany({ data: chunk })).count;
    } catch {
      for (const r of chunk) { try { await prisma.input.create({ data: r }); count++; } catch { } }
    }
  }
  return count;
}

// ==== الطريقة القديمة: upsert واحد لكل صف (master) ====
async function oldUpsertMaster(rows) {
  let count = 0;
  for (const fields of rows) {
    try {
      await prisma.master.upsert({ where: { accountNo: fields.accountNo }, update: fields, create: fields });
      count++;
    } catch { }
  }
  return count;
}

// ==== الطريقة الجديدة: createMany للجديد + معاملات upsert للموجود ====
async function newUpsertMaster(rows) {
  // 1) الحسابات الموجودة مسبقًا
  const existing = new Set(
    (await prisma.master.findMany({ select: { accountNo: true } })).map(m => m.accountNo)
  );
  const fresh = [];
  const toUpdate = [];
  for (const fields of rows) {
    if (existing.has(fields.accountNo)) toUpdate.push(fields);
    else fresh.push(fields);
  }

  let count = 0;

  // 2) الصفوف الجديدة: createMany (سريع جدًا)
  for (let i = 0; i < fresh.length; i += 400) {
    const chunk = fresh.slice(i, i + 400);
    try {
      count += (await prisma.master.createMany({ data: chunk })).count;
    } catch {
      for (const f of chunk) {
        try {
          await prisma.master.upsert({ where: { accountNo: f.accountNo }, update: f, create: f });
          count++;
        } catch { }
      }
    }
  }

  // 3) الصفوف الموجودة: upsert بدفعات داخل معاملة
  const ops = toUpdate.map(fields => () =>
    prisma.master.upsert({ where: { accountNo: fields.accountNo }, update: fields, create: fields })
  );
  for (let i = 0; i < ops.length; i += 500) {
    const chunk = ops.slice(i, i + 500);
    try {
      await prisma.$transaction(chunk.map(op => op()), { timeout: TX_TIMEOUT, maxWait: 10_000 });
      count += chunk.length;
    } catch {
      for (const op of chunk) { try { await op(); count++; } catch { } }
    }
  }
  return count;
}

async function timed(label, fn, ...args) {
  const t = Date.now();
  const count = await fn(...args);
  const ms = Date.now() - t;
  const perRow = (ms / Math.max(count, 1)).toFixed(3);
  console.log(`${label}: ${count} صف في ${sec(ms)} (${perRow} مللي/صف)`);
  return ms;
}

async function main() {
  console.log('=== تجهيز بيانات التجربة ===');
  await prisma.input.deleteMany();
  await prisma.master.deleteMany();
  const inputRows = fakeInputRows(N_INPUT);
  const masterRows = fakeMasterRows(N_MASTER);
  console.log(`input: ${N_INPUT} صف | master: ${N_MASTER} صف\n`);

  console.log('=== جدول Input ===');
  const oldInputMs = await timed('الطريقة القديمة (صف-بصف)   ', oldInsertInput, inputRows);
  await prisma.input.deleteMany();
  const newInputMs = await timed('الطريقة الجديدة (createMany) ', newInsertInput, inputRows);
  console.log(`التحسن: ${(oldInputMs / newInputMs).toFixed(1)}x أسرع\n`);

  console.log('=== جدول Master (upsert) ===');
  const oldMasterMs = await timed('الطريقة القديمة (صف-بصف)          ', oldUpsertMaster, masterRows);
  await prisma.master.deleteMany();
  const newFreshMs = await timed('الجديدة - استيراد أول (createMany)  ', newUpsertMaster, masterRows);
  const newUpdateMs = await timed('الجديدة - إعادة استيراد (تحديث)     ', newUpsertMaster, masterRows);
  console.log(`تحسن الاستيراد الأول: ${(oldMasterMs / newFreshMs).toFixed(1)}x أسرع (النمط الشائع)`);
  console.log(`تحسن إعادة الاستيراد: ${(oldMasterMs / newUpdateMs).toFixed(1)}x أسرع\n`);

  // إسقاط على ملف حقيقي كبير
  const perRowOld = oldInputMs / N_INPUT;
  const perRowNew = newInputMs / N_INPUT;
  const big = 200_000;
  console.log('=== إسقاط زمني لملف invest.mdb كبير (تقديري) ===');
  console.log(`~${big.toLocaleString('en-US')} صف input: قديمًا ${sec(perRowOld * big)} → جديدًا ${sec(perRowNew * big)}`);

  await prisma.$disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });

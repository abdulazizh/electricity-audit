// توليد ملف Excel تجريبي ضخم بجدول input (50 ألف صف) لاختبار سرعة الاستيراد
import * as XLSX from 'xlsx';

const N = 50_000;
const rows = [];
for (let i = 0; i < N; i++) {
  rows.push({
    i_accountno: 'E' + (500000 + i),
    I_type: (i % 5) + 1,
    I_read: 2000 + i,
    I_read_dt: '2026-02-10',
    i_enterdte: '2026-02-15',
    i_entername: 'مفتش ' + (i % 12),
    i_meter: 8000 + (i % 500),
    i_meter_old: 7900 + (i % 500),
    i_amount: 3 + (i % 30),
    i_custcode: (i % 8) + 1,
    i_sector: (i % 15) + 1,
    i_end_time: '09:45',
  });
}

const ws = XLSX.utils.json_to_sheet(rows);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'input');
XLSX.writeFile(wb, '/tmp/test-input-50k.xlsx');
console.log('تم إنشاء /tmp/test-input-50k.xlsx بعدد', N, 'صف');

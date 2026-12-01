// توليد ملف Excel تجريبي لجدول master (5 آلاف صف) لاختبار مسار upsert
import * as XLSX from 'xlsx';

const N = 5_000;
const rows = [];
for (let i = 0; i < N; i++) {
  rows.push({
    m_accountno: 'X' + (700000 + i),
    m_name: 'مشترك اختبار ' + i,
    m_region: (i % 20) + 1,
    m_sect: (i % 9) + 1,
    m_state: (i % 4) + 1,
    m_serial: 1000 + i,
    m_meter: 5000 + (i % 900),
    m_lastread: 3000 + i,
    m_prevread: 2900 + i,
    m_payment: (i % 100) * 250,
    m_outs: (i % 50) * 500,
    M_CONSUM1: 100 + (i % 200),
    M_CONSUM2: 110 + (i % 200),
    m_note: 'ملاحظة ' + i,
  });
}

const ws = XLSX.utils.json_to_sheet(rows);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'master');
XLSX.writeFile(wb, '/tmp/test-master-5k.xlsx');
console.log('تم إنشاء /tmp/test-master-5k.xlsx بعدد', N, 'صف');

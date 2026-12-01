export interface Stats {
  master: number
  input: number
  output: number
  cobill: number
  custType: number
  codeRem: number
  auditRecords: number
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface MasterRecord {
  id: string
  // معلومات الحساب
  accountNo: string
  oldAccount: number | null
  oldAccountAgg: number | null
  accountNoBef: string | null
  accountOldCom: string | null
  // الموقع
  region: number | null
  sect: number | null
  state: number | null
  serial: number | null
  name: string | null
  phase: number | null
  houseNo: string | null
  address: string | null
  street: number | null
  streetNo: number | null
  houseNo2: string | null
  address2: string | null
  // معلومات المقياس
  meter: number | null
  meterDate: string | null
  facter: number | null
  oldExch: string | null
  fee: number | null
  // معلومات الاشتراك
  outs: number | null
  cust: number | null
  custNew: number | null
  instalNo: number | null
  // القراءات
  lastRead: number | null
  lastDate: string | null
  prevRead: number | null
  prevDate: string | null
  billDate: string | null
  def: number | null
  // المدفوعات
  payment: number | null
  payDate: string | null
  // معلومات إضافية
  out1517: number | null
  badMtr: number | null
  note: string | null
  prevOuts: number | null
  // الاستهلاك الشهري
  consum1: number | null
  period1: number | null
  consum2: number | null
  period2: number | null
  consum3: number | null
  period3: number | null
  // الديون
  outsBf: number | null
  outsBef17: number | null
  // حقول إضافية
  avgConsum: number | null
  sector: number | null
  // وصف الصنف
  custDesc: string | null
}

export interface CobillRecord {
  id: string
  accountNo: string
  name: string | null
  meterNo: number | null
  lastRead: number | null
  lastDate: string | null
  prevRead: number | null
  prevDate: string | null
  avgConsum: number | null
  sector: number | null
}

export interface OutputRecord {
  id: string
  accountNo: string
  name: string | null
  read: number | null
  readDate: string | null
  prevRead: number | null
  prevDate: string | null
  type: number | null
  enterName: string | null
  sector: number | null
  amount: number | null
  amountBef: number | null
  amountAll: number | null
  outs: number | null
  closeRead: number | null
  closeDate: string | null
}

export interface InputRecord {
  id: string
  accountNo: string
  type: number | null
  read: number | null
  readDate: string | null
  enterName: string | null
  sector: number | null
}

export interface AuditRecord {
  id: string
  accountNo: string
  currentRead: number | null
  currentDate: string | null
  prevRead: number | null
  prevDate: string | null
  diff: number | null
  days: number | null
  dailyRate: number | null
  rate1: number | null
  rate2: number | null
  rate3: number | null
  subscriberName: string | null
  enterName: string | null
  statusCode: number
  statusDesc: string
  isAccepted: boolean
  needsReview: boolean
  /** حالة التحقق: true = صحيحة (تثبيت)، false = خاطئة (حذف)، null = لم يتم التحقق */
  verified: boolean | null
  manuallyVerified: boolean
  isDuplicate: boolean
  notes: string | null
  avgLast3Consum?: number | null
}

export interface MDBTable {
  name: string
  rowCount: number
  columns: string[]
  detectedType: string | null
}

export interface MDBPreview {
  fileName: string
  fileSize: number
  tables: MDBTable[]
}

export interface MasterStats {
  total: number
  avgConsum: string
  avgLastRead: string
  totalPayment: number
  totalOuts: number
  totalOutsBf: number
  totalOutsBef17: number
  totalDebts: number
}

export interface AuditStats {
  total: number
  accepted: number
  needsReview: number
  high: number
  highRejected: number
  cycle: number
  correct: number
  incorrect: number
  undecided: number
  verifiedCorrect: number
  verifiedIncorrect: number
  pending: number
  duplicates: number
}

export const statusColors: Record<number, string> = {
  0: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  1: 'bg-slate-100 text-slate-600 border border-slate-200',
  2: 'bg-red-50 text-red-700 border border-red-200',
  3: 'bg-yellow-50 text-yellow-700 border border-yellow-200',
  4: 'bg-orange-50 text-orange-700 border border-orange-200',
  5: 'bg-slate-100 text-slate-700 border border-slate-300',
  6: 'bg-red-100 text-red-800 border border-red-300',
  7: 'bg-amber-50 text-amber-700 border border-amber-200',
  8: 'bg-violet-50 text-violet-700 border border-violet-200',
  11: 'bg-yellow-50 text-yellow-700 border border-yellow-200',
  12: 'bg-gray-100 text-gray-600 border border-gray-200',
  14: 'bg-blue-50 text-blue-700 border border-blue-200',
  15: 'bg-rose-50 text-rose-700 border border-rose-200',
  16: 'bg-zinc-100 text-zinc-700 border border-zinc-200',
  17: 'bg-teal-50 text-teal-700 border border-teal-200',
}

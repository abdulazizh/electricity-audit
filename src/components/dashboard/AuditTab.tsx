import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  CheckCircle2,
  Download,
  Loader2,
  Printer,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { LoadingSpinner, PaginationBar, SearchInput } from '@/components/dashboard/shared'
import { statusColors } from '@/lib/dashboard/types'
import type { AuditRecord } from '@/lib/dashboard/types'
import type { DashboardState } from '@/hooks/use-dashboard'

function SortableHeader({
  label,
  field,
  sort,
  onSort,
  className,
}: {
  label: string
  field: string
  sort: string
  onSort: (value: string) => void
  className: string
}) {
  const arrow = sort === field ? '▲' : sort === `${field}-desc` ? '▼' : ''
  return (
    <th
      className={`${className} cursor-pointer hover:brightness-95`}
      onClick={() => onSort(sort === field ? `${field}-desc` : field)}
    >
      {label} {arrow}
    </th>
  )
}

function VerificationCell({
  record,
  onUpdate,
}: {
  record: AuditRecord
  onUpdate: DashboardState['updateAuditRecord']
}) {
  const [notes, setNotes] = useState(record.notes ?? '')

  useEffect(() => {
    setNotes(record.notes ?? '')
  }, [record.id, record.notes])

  const isCorrect = record.verified === true
  const isWrong = record.verified === false
  const isManual = record.manuallyVerified

  // الضغط على نفس الزر يوافق على القيمة (تتحول إلى تحقق يدوي)،
  // والضغط مرة أخرى على قرار يدوي يلغيه ويعيد السجل إلى «لم يتم التحقق»
  const toggle = (value: boolean) => {
    const next = record.verified === value && record.manuallyVerified ? null : value
    void onUpdate(record.id, { verified: next })
  }

  const saveNotes = () => {
    if (notes !== (record.notes ?? '')) void onUpdate(record.id, { notes })
  }

  // حقل التحقق يظهر فقط للقراءات التي تحتاج مراجعة
  if (!record.needsReview) {
    return <span className="text-slate-300">-</span>
  }

  return (
    <div className="flex items-center justify-center gap-1">
      <button
        type="button"
        aria-label="صحيحة"
        aria-pressed={isCorrect && isManual}
        title="قراءة صحيحة (تثبيت)"
        onClick={() => toggle(true)}
        className={`h-8 w-9 rounded-md border text-base font-bold leading-none transition-colors ${
          isCorrect && isManual
            ? 'bg-emerald-700 border-emerald-700 text-white'
            : isCorrect
              ? 'bg-emerald-50 border-emerald-300 text-emerald-600 hover:bg-emerald-100'
              : 'bg-white border-slate-200 text-slate-300 hover:bg-slate-50 hover:text-slate-500'
        }`}
      >
        ✓
      </button>
      <button
        type="button"
        aria-label="خاطئة"
        aria-pressed={isWrong && isManual}
        title="قراءة خاطئة (حذف)"
        onClick={() => toggle(false)}
        className={`h-8 w-9 rounded-md border text-base font-bold leading-none transition-colors ${
          isWrong && isManual
            ? 'bg-red-700 border-red-700 text-white'
            : isWrong
              ? 'bg-red-50 border-red-300 text-red-600 hover:bg-red-100'
              : 'bg-white border-slate-200 text-slate-300 hover:bg-slate-50 hover:text-slate-500'
        }`}
      >
        ✗
      </button>
      <span
        title={isManual ? 'تم التحقق يدويًا' : record.verified === null ? 'بانتظار قرار المستخدم' : 'قرار تلقائي'}
        className={`whitespace-nowrap text-[10px] ${isManual ? 'text-emerald-600' : 'text-slate-400'}`}
      >
        {isManual ? 'يدوي' : record.verified === null ? 'بانتظار' : 'تلقائي'}
      </span>
      <input
        aria-label="ملاحظة التحقيق"
        value={notes}
        onChange={event => setNotes(event.target.value)}
        onBlur={saveNotes}
        onKeyDown={event => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
        placeholder="تحقيق..."
        className="h-8 w-28 rounded-md border border-slate-200 bg-white px-2 text-center text-xs text-slate-700 outline-none focus:border-blue-400"
      />
    </div>
  )
}

export function AuditTab({ s }: { s: DashboardState }) {
  const printAudit = () => {
    const params = new URLSearchParams()
    if (s.auditFilter !== 'all') params.append('statusCode', s.auditFilter)
    if (s.auditSearch) params.append('search', s.auditSearch)
    window.open(`/api/print-audit?${params.toString()}`, '_blank')
  }

  const printDecisionReport = (decision: 'correct' | 'incorrect') => {
    window.open(`/api/print-audit?decision=${decision}`, '_blank')
  }

  return (
    <div className="space-y-4">
      <Card className="shadow-sm">
        <CardContent className="py-3">
          <div className="flex items-center gap-3 flex-wrap">
            <SearchInput
              placeholder="بحث برقم الحساب..."
              value={s.auditSearch}
              onChange={s.setAuditSearch}
            />
            <Select value={s.auditFilter} onValueChange={s.setAuditFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="جميع الحالات" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الحالات</SelectItem>
                <SelectItem value="needsReview">يحتاج مراجعة</SelectItem>
                <SelectItem value="undecided">بانتظار التحقق</SelectItem>
                <SelectItem value="verifiedCorrect">تم التحقق يدويًا ✓</SelectItem>
                <SelectItem value="verifiedIncorrect">تم التحقق يدويًا ✗</SelectItem>
                <SelectItem value="0">مقبول</SelectItem>
                <SelectItem value="2">مرفوض</SelectItem>
                <SelectItem value="6">عالي مرفوض</SelectItem>
                <SelectItem value="7">عالي</SelectItem>
                <SelectItem value="8">دورة</SelectItem>
                <SelectItem value="11">تساوي القراءات وتاريخها</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={s.handleExport}>
              <Download className="h-4 w-4 me-1" />
              تصدير
            </Button>
            <Button variant="outline" size="sm" onClick={printAudit}>
              <Printer className="h-4 w-4 me-1" />
              طباعة
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              onClick={() => printDecisionReport('correct')}
            >
              <CheckCircle2 className="h-4 w-4 me-1" />
              تقرير التثبيت ({s.auditStats?.verifiedCorrect || 0})
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="border-red-200 text-red-700 hover:bg-red-50"
              onClick={() => printDecisionReport('incorrect')}
            >
              <Trash2 className="h-4 w-4 me-1" />
              تقرير الحذف ({s.auditStats?.verifiedIncorrect || 0})
            </Button>
            <Button variant="outline" size="sm" onClick={s.runAudit} disabled={s.loading}>
              {s.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              <span className="me-1">إعادة التدقيق</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* بطاقات الإحصائيات */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <Card className="border-slate-200 hover:shadow-md transition-shadow cursor-pointer" onClick={() => s.setAuditFilter('all')}>
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-slate-700">{s.auditStats?.total?.toLocaleString('en-US') || 0}</p>
            <p className="text-xs text-slate-500">إجمالي</p>
          </CardContent>
        </Card>
        <Card className="border-emerald-200 bg-emerald-50/50 hover:shadow-md transition-shadow cursor-pointer" onClick={() => s.setAuditFilter('0')}>
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-emerald-600">{s.auditStats?.accepted?.toLocaleString('en-US') || 0}</p>
            <p className="text-xs text-emerald-600">مقبول</p>
          </CardContent>
        </Card>
        <Card className="border-amber-200 bg-amber-50/50 hover:shadow-md transition-shadow cursor-pointer" onClick={() => s.setAuditFilter('7')}>
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-amber-600">{s.auditStats?.high?.toLocaleString('en-US') || 0}</p>
            <p className="text-xs text-amber-600">عالي</p>
          </CardContent>
        </Card>
        <Card className="border-red-200 bg-red-50/50 hover:shadow-md transition-shadow cursor-pointer" onClick={() => s.setAuditFilter('6')}>
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-red-600">{s.auditStats?.highRejected?.toLocaleString('en-US') || 0}</p>
            <p className="text-xs text-red-600">عالي مرفوض</p>
          </CardContent>
        </Card>
        <Card className="border-violet-200 bg-violet-50/50 hover:shadow-md transition-shadow cursor-pointer" onClick={() => s.setAuditFilter('8')}>
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-violet-600">{s.auditStats?.cycle?.toLocaleString('en-US') || 0}</p>
            <p className="text-xs text-violet-600">دورة</p>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-slate-50/50 hover:shadow-md transition-shadow cursor-pointer" onClick={() => s.setAuditFilter('needsReview')}>
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-slate-600">{s.auditStats?.needsReview?.toLocaleString('en-US') || 0}</p>
            <p className="text-xs text-slate-600">مراجعة ({s.auditStats?.pending || 0} بانتظار التحقق)</p>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm">
        <CardContent className="p-0">
          {s.loading ? (
            <LoadingSpinner />
          ) : (
            <div className="h-[70vh] overflow-auto border rounded-lg">
              <table className="w-full min-w-[1700px] border-collapse text-sm text-center">
                <thead className="sticky top-0 z-20 bg-slate-200 shadow-sm">
                  <tr className="border-b-2 border-slate-400">
                    <th className="font-bold whitespace-nowrap text-slate-500 bg-slate-200 text-center p-3">#</th>
                    <SortableHeader label="رقم الحساب" field="accountNo" sort={s.auditSort} onSort={s.setAuditSort} className="font-bold whitespace-nowrap text-blue-600 bg-blue-50 text-center p-3 hover:bg-blue-200" />
                    <SortableHeader label="القراءة السابقة" field="prevRead" sort={s.auditSort} onSort={s.setAuditSort} className="font-bold whitespace-nowrap text-violet-700 bg-violet-100 text-center p-3 hover:bg-violet-200" />
                    <SortableHeader label="تاريخ السابقة" field="prevDate" sort={s.auditSort} onSort={s.setAuditSort} className="font-bold whitespace-nowrap text-violet-600 bg-violet-50 text-center p-3 hover:bg-violet-100" />
                    <SortableHeader label="القراءة الحالية" field="currentRead" sort={s.auditSort} onSort={s.setAuditSort} className="font-bold whitespace-nowrap text-orange-700 bg-orange-100 text-center p-3 hover:bg-orange-200" />
                    <SortableHeader label="تاريخ الحالية" field="currentDate" sort={s.auditSort} onSort={s.setAuditSort} className="font-bold whitespace-nowrap text-orange-600 bg-orange-50 text-center p-3 hover:bg-orange-100" />
                    <SortableHeader label="الاستهلاك" field="diff" sort={s.auditSort} onSort={s.setAuditSort} className="font-bold whitespace-nowrap text-emerald-600 bg-emerald-50 text-center p-3 hover:bg-emerald-200" />
                    <SortableHeader label="المدة" field="days" sort={s.auditSort} onSort={s.setAuditSort} className="font-bold whitespace-nowrap text-cyan-600 bg-cyan-50 text-center p-3 hover:bg-cyan-200" />
                    <SortableHeader label="المعدل" field="dailyRate" sort={s.auditSort} onSort={s.setAuditSort} className="font-bold whitespace-nowrap text-sky-700 bg-sky-100 text-center p-3 hover:bg-sky-200" />
                    <th className="font-bold whitespace-nowrap text-sky-600 bg-sky-50 text-center p-3">المعدل 1</th>
                    <th className="font-bold whitespace-nowrap text-sky-600 bg-sky-50 text-center p-3">المعدل 2</th>
                    <th className="font-bold whitespace-nowrap text-sky-600 bg-sky-50 text-center p-3">المعدل 3</th>
                    <SortableHeader label="الموظف" field="enterName" sort={s.auditSort} onSort={s.setAuditSort} className="font-bold whitespace-nowrap text-pink-600 bg-pink-50 text-center p-3 hover:bg-pink-200" />
                    <SortableHeader label="الحالة" field="statusCode" sort={s.auditSort} onSort={s.setAuditSort} className="font-bold whitespace-nowrap text-red-600 bg-red-50 text-center p-3 hover:bg-red-200" />
                    <th className="font-bold whitespace-nowrap text-emerald-700 bg-emerald-50 text-center p-3">التحقق / التحقيق</th>
                  </tr>
                </thead>
                <tbody>
                  {s.auditRecords.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-slate-50 border-b border-slate-100">
                      <td className="text-center p-2 text-slate-400">{(s.auditPagination.page - 1) * s.auditPagination.limit + idx + 1}</td>
                      <td className="text-center p-2 font-mono font-medium text-slate-700">{r.accountNo}</td>
                      <td className="text-center p-2 text-violet-700 font-bold bg-violet-50">{r.prevRead?.toLocaleString('en-US') || '-'}</td>
                      <td className="text-center p-2 text-violet-600 bg-violet-50/50">{r.prevDate || '-'}</td>
                      <td className="text-center p-2 text-orange-700 font-bold bg-orange-50">{r.currentRead?.toLocaleString('en-US') || '-'}</td>
                      <td className="text-center p-2 text-orange-600 bg-orange-50/50">{r.currentDate || '-'}</td>
                      <td className={`text-center p-2 ${r.diff && r.diff < 0 ? 'text-red-600 font-bold' : 'text-slate-600'}`}>
                        {r.diff?.toLocaleString('en-US') || '-'}
                      </td>
                      <td className="text-center p-2 text-slate-600">{r.days || '-'}</td>
                      <td className="text-center p-2 text-sky-700 font-bold bg-sky-50">{r.dailyRate ? Math.round(r.dailyRate) : '-'}</td>
                      <td className="text-center p-2 text-sky-600 bg-sky-50/50">{r.rate1 ? Math.round(r.rate1) : '-'}</td>
                      <td className="text-center p-2 text-sky-600 bg-sky-50/50">{r.rate2 ? Math.round(r.rate2) : '-'}</td>
                      <td className="text-center p-2 text-sky-600 bg-sky-50/50">{r.rate3 ? Math.round(r.rate3) : '-'}</td>
                      <td className="text-center p-2 text-slate-600">{r.enterName || '-'}</td>
                      <td className="text-center p-2">
                        <Badge className={statusColors[r.statusCode] || 'bg-gray-100'}>
                          {r.statusDesc}
                        </Badge>
                        {r.isDuplicate && (
                          <Badge className="bg-yellow-100 text-yellow-800 border border-yellow-300 ms-1">مكرر</Badge>
                        )}
                      </td>
                      <td className="text-center p-2">
                        <VerificationCell record={r} onUpdate={s.updateAuditRecord} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-3 pb-3">
            <PaginationBar
              pagination={s.auditPagination}
              onPageChange={s.loadAuditData}
              pageSize={s.auditPagination.limit}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

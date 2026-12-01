import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2, Trash2 } from 'lucide-react'
import { LoadingSpinner, PaginationBar, SearchInput } from '@/components/dashboard/shared'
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
    <div
      className={`${className} cursor-pointer hover:brightness-95 select-none`}
      onClick={() => onSort(sort === field ? `${field}-desc` : field)}
    >
      {label} {arrow}
    </div>
  )
}

export function InputsTab({ s }: { s: DashboardState }) {
  return (
    <div className="space-y-4">
      <Card className="shadow-sm">
        <CardContent className="py-3">
          <div className="flex items-center gap-3 flex-wrap">
            <SearchInput
              placeholder="بحث برقم الحساب..."
              value={s.inputSearch}
              onChange={s.setInputSearch}
              className="flex-1 max-w-sm"
            />
            {s.byEmployee.length > 0 && (
              <Select value={s.inputEmployeeFilter} onValueChange={s.setInputEmployeeFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="جميع الموظفين" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الموظفين</SelectItem>
                  {s.byEmployee.map(e => (
                    <SelectItem key={e.name} value={e.name}>{e.name} ({e.count})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button variant="destructive" size="sm" onClick={s.deleteInputs} disabled={s.loading}>
              {s.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              <span className="me-1">حذف القراءات</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {s.inputStats && (
        <div className="grid grid-cols-3 gap-4">
          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="py-3 text-center">
              <p className="text-2xl font-bold text-amber-700">{s.inputStats.total.toLocaleString('en-US')}</p>
              <p className="text-sm text-amber-600">إجمالي القراءات</p>
            </CardContent>
          </Card>
          <Card className="bg-green-50 border-green-200">
            <CardContent className="py-3 text-center">
              <p className="text-2xl font-bold text-green-700">{s.inputStats.withReadings.toLocaleString('en-US')}</p>
              <p className="text-sm text-green-600">قراءات مسجلة</p>
            </CardContent>
          </Card>
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="py-3 text-center">
              <p className="text-2xl font-bold text-blue-700">{s.inputStats.uniqueEmployees}</p>
              <p className="text-sm text-blue-600">موظفين</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="shadow-sm">
        <CardContent className="p-0">
          {s.loading ? (
            <LoadingSpinner />
          ) : (
            <div className="flex flex-col h-[60vh]">
              {/* العناوين الثابتة */}
              <div className="flex-shrink-0 bg-slate-200 border-b-2 border-slate-400 shadow-md">
                <div className="grid grid-cols-6 gap-0 text-center text-sm font-bold">
                  <div className="p-3 text-slate-500 bg-slate-200">#</div>
                  <SortableHeader label="رقم الحساب" field="accountNo" sort={s.inputSort} onSort={s.setInputSort} className="p-3 text-blue-600 bg-blue-50" />
                  <SortableHeader label="القراءة" field="read" sort={s.inputSort} onSort={s.setInputSort} className="p-3 text-orange-600 bg-orange-50" />
                  <SortableHeader label="تاريخ القراءة" field="readDate" sort={s.inputSort} onSort={s.setInputSort} className="p-3 text-orange-500 bg-orange-50" />
                  <SortableHeader label="الموظف" field="enterName" sort={s.inputSort} onSort={s.setInputSort} className="p-3 text-pink-600 bg-pink-50" />
                  <div className="p-3 text-indigo-600 bg-indigo-50">القطاع</div>
                </div>
              </div>
              {/* البيانات */}
              <div className="flex-1 overflow-y-auto">
                {s.inputData.map((r, idx) => (
                  <div key={r.id} className="grid grid-cols-6 gap-0 text-center text-sm border-b border-slate-100 hover:bg-slate-50">
                    <div className="p-2 text-slate-400">{(s.inputPagination.page - 1) * 50 + idx + 1}</div>
                    <div className="p-2 font-mono font-medium text-slate-700">{r.accountNo}</div>
                    <div className="p-2 text-orange-600">{r.read?.toLocaleString('en-US') || '-'}</div>
                    <div className="p-2 text-slate-500">{r.readDate || '-'}</div>
                    <div className="p-2 text-slate-600">{r.enterName || '-'}</div>
                    <div className="p-2 text-slate-600">{r.sector || '-'}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <PaginationBar pagination={s.inputPagination} onPageChange={s.loadInputData} />
    </div>
  )
}

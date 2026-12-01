import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { LoadingSpinner, PaginationBar, SearchInput } from '@/components/dashboard/shared'
import type { DashboardState } from '@/hooks/use-dashboard'

export function OutputTab({ s }: { s: DashboardState }) {
  return (
    <div className="space-y-4">
      <Card className="shadow-sm">
        <CardContent className="py-3">
          <div className="flex items-center gap-3 flex-wrap">
            <SearchInput
              placeholder="بحث..."
              value={s.outputSearch}
              onChange={s.setOutputSearch}
              className="flex-1 max-w-sm"
            />
            {s.outputByType.length > 0 && (
              <Select value={s.outputTypeFilter} onValueChange={s.setOutputTypeFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="جميع الأنواع" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الأنواع</SelectItem>
                  {s.outputByType.map(t => (
                    <SelectItem key={t.type} value={t.type.toString()}>نوع {t.type} ({t.count})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {s.outputByEmployee.length > 0 && (
              <Select value={s.outputEmployeeFilter} onValueChange={s.setOutputEmployeeFilter}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="جميع الموظفين" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الموظفين</SelectItem>
                  {s.outputByEmployee.map(e => (
                    <SelectItem key={e.name} value={e.name}>{e.name} ({e.count})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </CardContent>
      </Card>

      {s.outputStats && (
        <div className="grid grid-cols-2 gap-4">
          <Card className="bg-purple-50 border-purple-200">
            <CardContent className="py-3 text-center">
              <p className="text-2xl font-bold text-purple-700">{s.outputStats.total.toLocaleString('en-US')}</p>
              <p className="text-sm text-purple-600">إجمالي السجلات</p>
            </CardContent>
          </Card>
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="py-3 text-center">
              <p className="text-2xl font-bold text-blue-700">{s.outputStats.avgConsum}</p>
              <p className="text-sm text-blue-600">متوسط الاستهلاك</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="shadow-sm">
        <CardContent className="p-0">
          {s.loading ? (
            <LoadingSpinner />
          ) : (
            <div className="h-[70vh] overflow-auto border rounded-lg">
              <table className="w-full border-collapse text-sm">
                <thead className="sticky top-0 z-20 bg-slate-200 shadow-sm">
                  <tr className="border-b-2 border-slate-400">
                    <th className="font-bold whitespace-nowrap text-slate-500 bg-slate-200 text-center p-2">#</th>
                    <th className="font-bold whitespace-nowrap text-blue-600 bg-blue-50 text-center p-2">رقم الحساب</th>
                    <th className="font-bold whitespace-nowrap text-emerald-600 bg-emerald-50 text-center p-2">الاسم</th>
                    <th className="font-bold whitespace-nowrap text-orange-700 bg-orange-100 text-center p-2">القراءة</th>
                    <th className="font-bold whitespace-nowrap text-violet-700 bg-violet-100 text-center p-2">السابقة</th>
                    <th className="font-bold whitespace-nowrap text-cyan-600 bg-cyan-50 text-center p-2">النوع</th>
                    <th className="font-bold whitespace-nowrap text-green-700 bg-green-100 text-center p-2 border-2 border-green-300">المبلغ</th>
                    <th className="font-bold whitespace-nowrap text-red-600 bg-red-50 text-center p-2">الديون</th>
                    <th className="font-bold whitespace-nowrap text-pink-600 bg-pink-50 text-center p-2">الموظف</th>
                    <th className="font-bold whitespace-nowrap text-indigo-600 bg-indigo-50 text-center p-2">القطاع</th>
                  </tr>
                </thead>
                <tbody>
                  {s.outputData.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-slate-50 border-b border-slate-100">
                      <td className="text-center p-2 text-slate-400">{(s.outputPagination.page - 1) * 50 + idx + 1}</td>
                      <td className="text-center p-2 font-mono font-medium text-slate-700">{r.accountNo}</td>
                      <td className="text-center p-2 text-slate-600 truncate max-w-[120px]">{r.name || '-'}</td>
                      <td className="text-center p-2 text-orange-700 font-bold bg-orange-50">{r.read?.toLocaleString('en-US') || '-'}</td>
                      <td className="text-center p-2 text-violet-700 font-bold bg-violet-50">{r.prevRead?.toLocaleString('en-US') || '-'}</td>
                      <td className="text-center p-2">
                        <Badge className={r.type === 5 ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-slate-100 text-slate-600'}>
                          {r.type || '-'}
                        </Badge>
                      </td>
                      <td className="text-center p-2 text-green-700 font-bold bg-green-50">{r.amount?.toLocaleString('en-US') || '-'}</td>
                      <td className="text-center p-2 text-red-600">{r.outs?.toLocaleString('en-US') || '-'}</td>
                      <td className="text-center p-2 text-slate-600">{r.enterName || '-'}</td>
                      <td className="text-center p-2 text-slate-600">{r.sector || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <PaginationBar pagination={s.outputPagination} onPageChange={s.loadOutputData} />
    </div>
  )
}

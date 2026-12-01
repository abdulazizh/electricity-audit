import { Card, CardContent } from '@/components/ui/card'
import { LoadingSpinner, PaginationBar, SearchInput } from '@/components/dashboard/shared'
import type { DashboardState } from '@/hooks/use-dashboard'

export function MasterTab({ s }: { s: DashboardState }) {
  return (
    <div className="space-y-4">
      <Card className="shadow-sm">
        <CardContent className="py-3">
          <div className="flex items-center gap-3 flex-wrap">
            <SearchInput
              placeholder="بحث برقم الحساب أو الاسم..."
              value={s.masterSearch}
              onChange={s.setMasterSearch}
            />
          </div>
        </CardContent>
      </Card>

      {s.masterStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="py-3 text-center">
              <p className="text-2xl font-bold text-blue-700">{s.masterStats.total.toLocaleString('en-US')}</p>
              <p className="text-sm text-blue-600">إجمالي المشتركين</p>
            </CardContent>
          </Card>
          <Card className="bg-green-50 border-green-200">
            <CardContent className="py-3 text-center">
              <p className="text-2xl font-bold text-green-700">{s.masterStats.avgConsum}</p>
              <p className="text-sm text-green-600">متوسط الاستهلاك</p>
            </CardContent>
          </Card>
          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="py-3 text-center">
              <p className="text-2xl font-bold text-amber-700">{s.masterStats.avgLastRead}</p>
              <p className="text-sm text-amber-600">متوسط القراءة</p>
            </CardContent>
          </Card>
          <Card className="bg-purple-50 border-purple-200">
            <CardContent className="py-3 text-center">
              <p className="text-2xl font-bold text-purple-700">{s.masterBySector.length}</p>
              <p className="text-sm text-purple-600">عدد القطاعات</p>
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
              <table className="w-full border-collapse text-xs">
                <thead className="sticky top-0 z-20 bg-slate-200 shadow-sm">
                  <tr className="border-b-2 border-slate-400">
                    <th className="font-bold whitespace-nowrap text-slate-500 bg-slate-200 text-center p-2">#</th>
                    <th className="font-bold whitespace-nowrap text-blue-600 bg-blue-50 text-center p-2">رقم الحساب</th>
                    <th className="font-bold whitespace-nowrap text-emerald-600 bg-emerald-50 text-center p-2">الاسم</th>
                    <th className="font-bold whitespace-nowrap text-amber-600 bg-amber-50 text-center p-2">العنوان</th>
                    <th className="font-bold whitespace-nowrap text-pink-600 bg-pink-50 text-center p-2">رقم المقياس</th>
                    <th className="font-bold whitespace-nowrap text-indigo-600 bg-indigo-50 text-center p-2">الصنف</th>
                    <th className="font-bold whitespace-nowrap text-violet-700 bg-violet-100 text-center p-2 border-2 border-violet-300">القراءة السابقة</th>
                    <th className="font-bold whitespace-nowrap text-orange-700 bg-orange-100 text-center p-2 border-2 border-orange-300">القراءة اللاحقة</th>
                    <th className="font-bold whitespace-nowrap text-emerald-700 bg-emerald-100 text-center p-2 border-2 border-emerald-300">الفرق</th>
                    <th className="font-bold whitespace-nowrap text-red-600 bg-red-50 text-center p-2">الديون</th>
                    <th className="font-bold whitespace-nowrap text-green-600 bg-green-50 text-center p-2">التسديد</th>
                    <th className="font-bold whitespace-nowrap text-slate-500 bg-slate-100 text-center p-2">ملاحظات</th>
                  </tr>
                </thead>
                <tbody>
                  {s.masterData.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-slate-50 border-b border-slate-100">
                      <td className="text-center p-2 text-slate-400">{(s.masterPagination.page - 1) * 50 + idx + 1}</td>
                      <td className="text-center p-2 font-mono font-medium text-slate-700">{r.accountNo}</td>
                      <td className="text-center p-2 text-slate-600 truncate max-w-[120px]">{r.name || '-'}</td>
                      <td className="text-center p-2 text-slate-600 truncate max-w-[100px]">{r.address || '-'}</td>
                      <td className="text-center p-2 text-slate-600">{r.meter?.toLocaleString('en-US') || '-'}</td>
                      <td className="text-center p-2 text-indigo-700 font-medium">{r.custDesc || r.cust || '-'}</td>
                      <td className="text-center p-2 text-violet-700 font-bold bg-violet-50">{r.prevRead?.toLocaleString('en-US') || '-'}</td>
                      <td className="text-center p-2 text-orange-700 font-bold bg-orange-50">{r.lastRead?.toLocaleString('en-US') || '-'}</td>
                      <td className="text-center p-2 text-emerald-700 font-bold bg-emerald-50">{r.def?.toLocaleString('en-US') || '-'}</td>
                      <td className="text-center p-2 text-red-600">{r.outs?.toLocaleString('en-US') || '-'}</td>
                      <td className="text-center p-2 text-green-600">{r.payment?.toLocaleString('en-US') || '-'}</td>
                      <td className="text-center p-2 text-slate-500 truncate max-w-[80px]">{r.note || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <PaginationBar pagination={s.masterPagination} onPageChange={s.loadMasterData} />
    </div>
  )
}

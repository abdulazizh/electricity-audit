import { Card, CardContent } from '@/components/ui/card'
import { LoadingSpinner, PaginationBar, SearchInput } from '@/components/dashboard/shared'
import type { DashboardState } from '@/hooks/use-dashboard'

export function CobillTab({ s }: { s: DashboardState }) {
  return (
    <div className="space-y-4">
      <Card className="shadow-sm">
        <CardContent className="py-3">
          <div className="flex items-center gap-3">
            <SearchInput
              placeholder="بحث..."
              value={s.cobillSearch}
              onChange={s.setCobillSearch}
              className="flex-1 max-w-sm"
            />
          </div>
        </CardContent>
      </Card>

      {s.cobillStats && (
        <div className="grid grid-cols-3 gap-4">
          <Card className="bg-green-50 border-green-200">
            <CardContent className="py-3 text-center">
              <p className="text-2xl font-bold text-green-700">{s.cobillStats.total.toLocaleString('en-US')}</p>
              <p className="text-sm text-green-600">إجمالي الفواتير</p>
            </CardContent>
          </Card>
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="py-3 text-center">
              <p className="text-2xl font-bold text-blue-700">{s.cobillStats.avgConsum}</p>
              <p className="text-sm text-blue-600">متوسط الاستهلاك</p>
            </CardContent>
          </Card>
          <Card className="bg-amber-50 border-amber-200">
            <CardContent className="py-3 text-center">
              <p className="text-2xl font-bold text-amber-700">{s.cobillStats.avgLastRead}</p>
              <p className="text-sm text-amber-600">متوسط القراءة</p>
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
                <div className="grid grid-cols-8 gap-0 text-center text-sm font-bold">
                  <div className="p-3 text-slate-500 bg-slate-200">#</div>
                  <div className="p-3 text-blue-600 bg-blue-50">رقم الحساب</div>
                  <div className="p-3 text-emerald-600 bg-emerald-50">الاسم</div>
                  <div className="p-3 text-pink-600 bg-pink-50">رقم العداد</div>
                  <div className="p-3 text-purple-600 bg-purple-50">القراءة السابقة</div>
                  <div className="p-3 text-orange-600 bg-orange-50">القراءة الأخيرة</div>
                  <div className="p-3 text-cyan-600 bg-cyan-50">متوسط</div>
                  <div className="p-3 text-indigo-600 bg-indigo-50">القطاع</div>
                </div>
              </div>
              {/* البيانات */}
              <div className="flex-1 overflow-y-auto">
                {s.cobillData.map((r, idx) => (
                  <div key={r.id} className="grid grid-cols-8 gap-0 text-center text-sm border-b border-slate-100 hover:bg-slate-50">
                    <div className="p-2 text-slate-400">{(s.cobillPagination.page - 1) * 50 + idx + 1}</div>
                    <div className="p-2 font-mono font-medium text-slate-700">{r.accountNo}</div>
                    <div className="p-2 text-slate-600 truncate max-w-[120px]">{r.name || '-'}</div>
                    <div className="p-2 text-slate-600">{r.meterNo?.toLocaleString('en-US') || '-'}</div>
                    <div className="p-2 text-purple-600">{r.prevRead?.toLocaleString('en-US') || '-'}</div>
                    <div className="p-2 text-orange-600">{r.lastRead?.toLocaleString('en-US') || '-'}</div>
                    <div className="p-2 text-cyan-600 font-medium">{r.avgConsum?.toLocaleString('en-US') || '-'}</div>
                    <div className="p-2 text-slate-600">{r.sector || '-'}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <PaginationBar pagination={s.cobillPagination} onPageChange={s.loadCobillData} />
    </div>
  )
}

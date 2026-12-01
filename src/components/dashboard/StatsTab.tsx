import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  BarChart3,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  FileText,
  Receipt,
  Users,
} from 'lucide-react'
import type { DashboardState } from '@/hooks/use-dashboard'

export function StatsTab({ s }: { s: DashboardState }) {
  return (
    <div className="space-y-4">
      {/* العنوان */}
      <Card className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg">
        <CardContent className="py-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">لوحة الإحصائيات الشاملة</h2>
              <p className="text-blue-100 mt-1">نظرة عامة على جميع البيانات والمؤشرات</p>
            </div>
            <BarChart3 className="h-12 w-12 opacity-50" />
          </div>
        </CardContent>
      </Card>

      {/* الإحصائيات الرئيسية */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card className="shadow-md hover:shadow-lg transition-shadow">
          <CardContent className="pt-6 text-center">
            <div className="p-3 bg-blue-100 rounded-full w-fit mx-auto mb-3">
              <Database className="h-6 w-6 text-blue-600" />
            </div>
            <p className="text-3xl font-bold text-slate-800">{s.stats?.master?.toLocaleString('en-US') || 0}</p>
            <p className="text-sm text-slate-500">مشترك</p>
          </CardContent>
        </Card>
        <Card className="shadow-md hover:shadow-lg transition-shadow">
          <CardContent className="pt-6 text-center">
            <div className="p-3 bg-amber-100 rounded-full w-fit mx-auto mb-3">
              <FileSpreadsheet className="h-6 w-6 text-amber-600" />
            </div>
            <p className="text-3xl font-bold text-slate-800">{s.stats?.input?.toLocaleString('en-US') || 0}</p>
            <p className="text-sm text-slate-500">قراءة مدخلة</p>
          </CardContent>
        </Card>
        <Card className="shadow-md hover:shadow-lg transition-shadow">
          <CardContent className="pt-6 text-center">
            <div className="p-3 bg-green-100 rounded-full w-fit mx-auto mb-3">
              <Receipt className="h-6 w-6 text-green-600" />
            </div>
            <p className="text-3xl font-bold text-slate-800">{s.stats?.cobill?.toLocaleString('en-US') || 0}</p>
            <p className="text-sm text-slate-500">فاتورة</p>
          </CardContent>
        </Card>
        <Card className="shadow-md hover:shadow-lg transition-shadow">
          <CardContent className="pt-6 text-center">
            <div className="p-3 bg-purple-100 rounded-full w-fit mx-auto mb-3">
              <FileText className="h-6 w-6 text-purple-600" />
            </div>
            <p className="text-3xl font-bold text-slate-800">{s.stats?.output?.toLocaleString('en-US') || 0}</p>
            <p className="text-sm text-slate-500">سجل خرج</p>
          </CardContent>
        </Card>
        <Card className="shadow-md hover:shadow-lg transition-shadow">
          <CardContent className="pt-6 text-center">
            <div className="p-3 bg-indigo-100 rounded-full w-fit mx-auto mb-3">
              <Users className="h-6 w-6 text-indigo-600" />
            </div>
            <p className="text-3xl font-bold text-slate-800">{s.byEmployee.length}</p>
            <p className="text-sm text-slate-500">موظف</p>
          </CardContent>
        </Card>
        <Card className="shadow-md hover:shadow-lg transition-shadow">
          <CardContent className="pt-6 text-center">
            <div className="p-3 bg-emerald-100 rounded-full w-fit mx-auto mb-3">
              <ClipboardCheck className="h-6 w-6 text-emerald-600" />
            </div>
            <p className="text-3xl font-bold text-slate-800">{s.stats?.auditRecords?.toLocaleString('en-US') || 0}</p>
            <p className="text-sm text-slate-500">مدقق</p>
          </CardContent>
        </Card>
      </div>

      {/* مؤشرات القراءة */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="pt-6 text-center">
            <p className="text-sm text-green-600 mb-1">نسبة التغطية (القراءات/المشتركين)</p>
            <p className="text-4xl font-bold text-green-700">
              {s.stats?.master ? Math.round(((s.stats.input || 0) / s.stats.master) * 100) : 0}%
            </p>
            <p className="text-xs text-green-500 mt-1">نسبة القراءات المدخلة</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="pt-6 text-center">
            <p className="text-sm text-blue-600 mb-1">متوسط الاستهلاك</p>
            <p className="text-4xl font-bold text-blue-700">{s.masterStats?.avgConsum || 0}</p>
            <p className="text-xs text-blue-500 mt-1">كيلوواط/شهر</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
          <CardContent className="pt-6 text-center">
            <p className="text-sm text-amber-600 mb-1">متوسط القراءة</p>
            <p className="text-4xl font-bold text-amber-700">{s.masterStats?.avgLastRead || 0}</p>
            <p className="text-xs text-amber-500 mt-1">كيلوواط</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="pt-6 text-center">
            <p className="text-sm text-purple-600 mb-1">عدد القطاعات</p>
            <p className="text-4xl font-bold text-purple-700">{s.masterBySector.length}</p>
            <p className="text-xs text-purple-500 mt-1">قطاع</p>
          </CardContent>
        </Card>
      </div>

      {/* الإحصائيات المالية */}
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-emerald-500" />
            الإحصائيات المالية
          </CardTitle>
          <CardDescription>مجموع المبالغ المدفوعة والديون</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="text-center p-4 bg-emerald-50 rounded-lg border border-emerald-200">
              <p className="text-2xl font-bold text-emerald-600">{s.masterStats?.totalPayment?.toLocaleString('en-US') || 0}</p>
              <p className="text-xs text-emerald-600">إجمالي المدفوعات</p>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-lg border border-red-200">
              <p className="text-2xl font-bold text-red-600">{s.masterStats?.totalDebts?.toLocaleString('en-US') || 0}</p>
              <p className="text-xs text-red-600">إجمالي الديون</p>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-200">
              <p className="text-2xl font-bold text-orange-600">{s.masterStats?.totalOuts?.toLocaleString('en-US') || 0}</p>
              <p className="text-xs text-orange-600">الديون الحالية</p>
            </div>
            <div className="text-center p-4 bg-amber-50 rounded-lg border border-amber-200">
              <p className="text-2xl font-bold text-amber-600">{s.masterStats?.totalOutsBf?.toLocaleString('en-US') || 0}</p>
              <p className="text-xs text-amber-600">ديون سابقة</p>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-200">
              <p className="text-2xl font-bold text-yellow-600">{s.masterStats?.totalOutsBef17?.toLocaleString('en-US') || 0}</p>
              <p className="text-xs text-yellow-600">ديون قبل 2017</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* إحصائيات التدقيق */}
      {s.auditStats && (
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-emerald-500" />
              إحصائيات التدقيق
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
              <div className="text-center p-4 bg-slate-50 rounded-lg">
                <p className="text-3xl font-bold text-slate-700">{s.auditStats.total?.toLocaleString('en-US') || 0}</p>
                <p className="text-xs text-slate-500">إجمالي</p>
              </div>
              <div className="text-center p-4 bg-emerald-50 rounded-lg">
                <p className="text-3xl font-bold text-emerald-600">{s.auditStats.accepted?.toLocaleString('en-US') || 0}</p>
                <p className="text-xs text-emerald-600">مقبول</p>
                <p className="text-xs text-emerald-500">{s.auditStats.total ? Math.round((s.auditStats.accepted / s.auditStats.total) * 100) : 0}%</p>
              </div>
              <div className="text-center p-4 bg-amber-50 rounded-lg">
                <p className="text-3xl font-bold text-amber-600">{s.auditStats.high?.toLocaleString('en-US') || 0}</p>
                <p className="text-xs text-amber-600">عالي</p>
                <p className="text-xs text-amber-500">{s.auditStats.total ? Math.round((s.auditStats.high / s.auditStats.total) * 100) : 0}%</p>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <p className="text-3xl font-bold text-red-600">{s.auditStats.highRejected?.toLocaleString('en-US') || 0}</p>
                <p className="text-xs text-red-600">عالي مرفوض</p>
                <p className="text-xs text-red-500">{s.auditStats.total ? Math.round((s.auditStats.highRejected / s.auditStats.total) * 100) : 0}%</p>
              </div>
              <div className="text-center p-4 bg-violet-50 rounded-lg">
                <p className="text-3xl font-bold text-violet-600">{s.auditStats.cycle?.toLocaleString('en-US') || 0}</p>
                <p className="text-xs text-violet-600">دورة</p>
                <p className="text-xs text-violet-500">{s.auditStats.total ? Math.round((s.auditStats.cycle / s.auditStats.total) * 100) : 0}%</p>
              </div>
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <p className="text-3xl font-bold text-blue-600">{s.auditStats.needsReview?.toLocaleString('en-US') || 0}</p>
                <p className="text-xs text-blue-600">مراجعة</p>
                <p className="text-xs text-blue-500">{s.auditStats.total ? Math.round((s.auditStats.needsReview / s.auditStats.total) * 100) : 0}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* توزيع حسب القطاع */}
      {s.masterBySector.length > 0 && (
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-sm">توزيع المشتركين حسب القطاع</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {s.masterBySector.map(sector => (
                <Badge key={sector.sector as number} variant="outline" className="text-sm px-3 py-1">
                  قطاع {sector.sector}: {sector.count.toLocaleString('en-US')}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* أداء الموظفين */}
      {s.byEmployee.length > 0 && (
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-indigo-500" />
              أداء الموظفين
            </CardTitle>
            <CardDescription>توزيع القراءات حسب الموظف</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {s.byEmployee.slice(0, 10).map((e, idx) => {
                const percentage = (e.count / (s.stats?.input || 1)) * 100;
                return (
                  <div key={e.name} className="flex items-center gap-3">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                      idx === 0 ? 'bg-yellow-100 text-yellow-700' :
                      idx === 1 ? 'bg-slate-200 text-slate-700' :
                      idx === 2 ? 'bg-amber-100 text-amber-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {idx + 1}
                    </span>
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-1">
                        <p className="font-medium text-slate-700">{e.name}</p>
                        <Badge variant="secondary">{e.count.toLocaleString('en-US')}</Badge>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full">
                        <div
                          className={`h-2 rounded-full ${
                            idx === 0 ? 'bg-gradient-to-r from-yellow-400 to-yellow-500' :
                            idx === 1 ? 'bg-gradient-to-r from-slate-300 to-slate-400' :
                            idx === 2 ? 'bg-gradient-to-r from-amber-300 to-amber-400' :
                            'bg-gradient-to-r from-blue-400 to-blue-500'
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

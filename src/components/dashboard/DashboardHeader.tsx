import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { AlertCircle, CheckCircle, Database, FileSpreadsheet, Zap } from 'lucide-react'
import type { Stats } from '@/lib/dashboard/types'

export function DashboardHeader({
  stats,
  error,
  success,
  wide = false,
}: {
  stats: Stats | null
  error: string | null
  success: string | null
  wide?: boolean
}) {
  return (
    <>
      <header className="bg-white shadow-sm border-b sticky top-0 z-50">
        <div className={`px-4 py-3 ${wide ? 'w-full' : 'max-w-7xl mx-auto'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl shadow-lg">
                <Zap className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">نظام تدقيق قراءات الكهرباء</h1>
                <p className="text-sm text-slate-500">تدقيق ومتابعة قراءات العدادات</p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {stats && (
                <>
                  <Badge variant="outline" className="gap-1 bg-blue-50">
                    <Database className="h-3 w-3" />
                    {stats.master?.toLocaleString('en-US') || 0} مشترك
                  </Badge>
                  <Badge variant="outline" className="gap-1 bg-amber-50">
                    <FileSpreadsheet className="h-3 w-3" />
                    {stats.input?.toLocaleString('en-US') || 0} قراءة
                  </Badge>
                  {stats.auditRecords > 0 && (
                    <Badge className="bg-green-600 gap-1">
                      <CheckCircle className="h-3 w-3" />
                      تم التدقيق
                    </Badge>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert className="mb-4 bg-green-50 border-green-200">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-700">{success}</AlertDescription>
        </Alert>
      )}
    </>
  )
}

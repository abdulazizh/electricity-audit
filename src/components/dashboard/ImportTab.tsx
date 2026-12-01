import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  CheckCircle,
  ClipboardCheck,
  Database,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  KeyRound,
  Loader2,
  Receipt,
  Trash2,
  Upload,
  Users,
} from 'lucide-react'
import type { DashboardState } from '@/hooks/use-dashboard'

export function ImportTab({ s }: { s: DashboardState }) {
  return (
    <>
      <input ref={s.investDbInputRef} type="file" className="hidden" accept=".mdb,.accdb,.xlsx,.xls" onChange={(e) => s.handleFileChange(e, 'all')} />
      <input ref={s.inputFileRef} type="file" className="hidden" accept=".mdb,.accdb,.xlsx,.xls,.csv" onChange={(e) => s.handleFileChange(e, 'input')} />
      <input ref={s.masterInputRef} type="file" className="hidden" accept=".mdb,.accdb,.xlsx,.xls,.csv" onChange={(e) => s.handleFileChange(e, 'master')} />
      <input ref={s.cobillInputRef} type="file" className="hidden" accept=".mdb,.accdb,.xlsx,.xls,.csv" onChange={(e) => s.handleFileChange(e, 'cobill')} />
      <input ref={s.outputInputRef} type="file" className="hidden" accept=".mdb,.accdb,.xlsx,.xls,.csv" onChange={(e) => s.handleFileChange(e, 'output')} />
      <input ref={s.custtypeInputRef} type="file" className="hidden" accept=".mdb,.accdb,.xlsx,.xls,.csv" onChange={(e) => s.handleFileChange(e, 'custtype')} />
      <input ref={s.codremInputRef} type="file" className="hidden" accept=".mdb,.accdb,.xlsx,.xls,.csv" onChange={(e) => s.handleFileChange(e, 'codrem')} />
      <input ref={s.mdbPreviewInputRef} type="file" className="hidden" accept=".mdb,.accdb" onChange={s.handleMDBFileChange} />

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-blue-700">{s.stats?.master?.toLocaleString('en-US') || 0}</p>
            <p className="text-xs text-blue-600">المشتركين</p>
          </CardContent>
        </Card>
        <Card className="bg-amber-50 border-amber-200">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-amber-700">{s.stats?.input?.toLocaleString('en-US') || 0}</p>
            <p className="text-xs text-amber-600">القراءات</p>
          </CardContent>
        </Card>
        <Card className="bg-green-50 border-green-200">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-green-700">{s.stats?.cobill?.toLocaleString('en-US') || 0}</p>
            <p className="text-xs text-green-600">الفواتير</p>
          </CardContent>
        </Card>
        <Card className="bg-purple-50 border-purple-200">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-purple-700">{s.stats?.output?.toLocaleString('en-US') || 0}</p>
            <p className="text-xs text-purple-600">الخرج</p>
          </CardContent>
        </Card>
        <Card className="bg-pink-50 border-pink-200">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-pink-700">{s.stats?.custType?.toLocaleString('en-US') || 0}</p>
            <p className="text-xs text-pink-600">أنواع المشتركين</p>
          </CardContent>
        </Card>
        <Card className="bg-indigo-50 border-indigo-200">
          <CardContent className="py-3 text-center">
            <p className="text-2xl font-bold text-indigo-700">{s.stats?.codeRem?.toLocaleString('en-US') || 0}</p>
            <p className="text-xs text-indigo-600">رموز الأسباب</p>
          </CardContent>
        </Card>
      </div>

      {/* Upload Section */}
      <div className="space-y-6">
        {/* كلمة مرور ملفات Access المشفرة (اختيارية) */}
        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-200">
          <KeyRound className="h-4 w-4 text-slate-400 shrink-0" />
          <Input
            type="password"
            dir="ltr"
            value={s.importPassword}
            onChange={(e) => s.setImportPassword(e.target.value)}
            placeholder="كلمة مرور ملف Access المشفّر — اختيارية (اتركها فارغة للملفات العادية)"
            className="h-9"
            autoComplete="new-password"
          />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload Individual Tables */}
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5 text-blue-600" />
                رفع ملفات منفصلة
              </CardTitle>
              <CardDescription>اختر نوع الجدول وارفع الملف المناسب</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {/* Master */}
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-2">
                    <Database className="h-5 w-5 text-blue-600" />
                    <span className="font-medium text-blue-700">المشتركين</span>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" className="bg-blue-600 hover:bg-blue-700" disabled={s.uploading} onClick={() => s.triggerFileInput(s.masterInputRef)}>
                      {s.uploadingType === 'master' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    </Button>
                    {s.isElectron && (
                      <Button size="sm" variant="outline" disabled={s.uploading} title="فتح من القرص" onClick={() => s.handleNativeOpen('master', ['mdb', 'accdb', 'xlsx', 'xls', 'csv'])}>
                        <FolderOpen className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Input */}
                <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg border border-amber-200">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-5 w-5 text-amber-600" />
                    <span className="font-medium text-amber-700">القراءات</span>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" className="bg-amber-600 hover:bg-amber-700" disabled={s.uploading} onClick={() => s.triggerFileInput(s.inputFileRef)}>
                      {s.uploadingType === 'input' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    </Button>
                    {s.isElectron && (
                      <Button size="sm" variant="outline" disabled={s.uploading} title="فتح من القرص" onClick={() => s.handleNativeOpen('input', ['mdb', 'accdb', 'xlsx', 'xls', 'csv'])}>
                        <FolderOpen className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Cobill */}
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-5 w-5 text-green-600" />
                    <span className="font-medium text-green-700">الفواتير</span>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" className="bg-green-600 hover:bg-green-700" disabled={s.uploading} onClick={() => s.triggerFileInput(s.cobillInputRef)}>
                      {s.uploadingType === 'cobill' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    </Button>
                    {s.isElectron && (
                      <Button size="sm" variant="outline" disabled={s.uploading} title="فتح من القرص" onClick={() => s.handleNativeOpen('cobill', ['mdb', 'accdb', 'xlsx', 'xls', 'csv'])}>
                        <FolderOpen className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Output */}
                <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg border border-purple-200">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-purple-600" />
                    <span className="font-medium text-purple-700">الخرج</span>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" className="bg-purple-600 hover:bg-purple-700" disabled={s.uploading} onClick={() => s.triggerFileInput(s.outputInputRef)}>
                      {s.uploadingType === 'output' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    </Button>
                    {s.isElectron && (
                      <Button size="sm" variant="outline" disabled={s.uploading} title="فتح من القرص" onClick={() => s.handleNativeOpen('output', ['mdb', 'accdb', 'xlsx', 'xls', 'csv'])}>
                        <FolderOpen className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* CustType */}
                <div className="flex items-center justify-between p-3 bg-pink-50 rounded-lg border border-pink-200">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-pink-600" />
                    <span className="font-medium text-pink-700">أنواع المشتركين</span>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" className="bg-pink-600 hover:bg-pink-700" disabled={s.uploading} onClick={() => s.triggerFileInput(s.custtypeInputRef)}>
                      {s.uploadingType === 'custtype' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    </Button>
                    {s.isElectron && (
                      <Button size="sm" variant="outline" disabled={s.uploading} title="فتح من القرص" onClick={() => s.handleNativeOpen('custtype', ['mdb', 'accdb', 'xlsx', 'xls', 'csv'])}>
                        <FolderOpen className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* CodeRem */}
                <div className="flex items-center justify-between p-3 bg-indigo-50 rounded-lg border border-indigo-200">
                  <div className="flex items-center gap-2">
                    <FileArchive className="h-5 w-5 text-indigo-600" />
                    <span className="font-medium text-indigo-700">رموز الأسباب</span>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700" disabled={s.uploading} onClick={() => s.triggerFileInput(s.codremInputRef)}>
                      {s.uploadingType === 'codrem' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    </Button>
                    {s.isElectron && (
                      <Button size="sm" variant="outline" disabled={s.uploading} title="فتح من القرص" onClick={() => s.handleNativeOpen('codrem', ['mdb', 'accdb', 'xlsx', 'xls', 'csv'])}>
                        <FolderOpen className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Upload All from MDB */}
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileArchive className="h-5 w-5 text-blue-600" />
                رفع قواعد البيانات
              </CardTitle>
              <CardDescription>ارفع ملفين: invest_db.mdb (البيانات الأساسية) و inputz_db.mdb (القراءات)</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* invest_db.mdb */}
              <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border-2 border-blue-200">
                <div className="p-3 bg-blue-100 rounded-xl">
                  <Database className="h-8 w-8 text-blue-600" />
                </div>
                <div className="flex-1">
                  <Label className="font-medium text-blue-700">invest_db.mdb</Label>
                  <p className="text-xs text-blue-600">master, cobill, output, custtype, codrem</p>
                  <p className="text-xs text-slate-500">البيانات الأساسية (بدون القراءات)</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    className="bg-blue-600 hover:bg-blue-700"
                    disabled={s.uploading}
                    onClick={() => s.triggerFileInput(s.investDbInputRef)}
                  >
                    {s.uploadingType === 'all' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    <span className="ms-2">رفع</span>
                  </Button>
                  {s.isElectron && (
                    <Button
                      variant="outline"
                      disabled={s.uploading}
                      title="فتح من القرص (نافذة النظام)"
                      onClick={() => s.handleNativeOpen('all', ['mdb', 'accdb', 'xlsx', 'xls'])}
                    >
                      <FolderOpen className="h-4 w-4" />
                      <span className="ms-2">فتح</span>
                    </Button>
                  )}
                </div>
              </div>

              {/* inputz_db.mdb */}
              <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg border-2 border-amber-200">
                <div className="p-3 bg-amber-100 rounded-xl">
                  <FileSpreadsheet className="h-8 w-8 text-amber-600" />
                </div>
                <div className="flex-1">
                  <Label className="font-medium text-amber-700">inputz_db.mdb</Label>
                  <p className="text-xs text-amber-600">جدول input فقط</p>
                  <p className="text-xs text-slate-500">قراءات العدادات الجديدة</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    className="bg-amber-600 hover:bg-amber-700"
                    disabled={s.uploading}
                    onClick={() => s.triggerFileInput(s.inputFileRef)}
                  >
                    {s.uploadingType === 'input' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    <span className="ms-2">رفع</span>
                  </Button>
                  {s.isElectron && (
                    <Button
                      variant="outline"
                      disabled={s.uploading}
                      title="فتح من القرص (نافذة النظام)"
                      onClick={() => s.handleNativeOpen('input', ['mdb', 'accdb', 'xlsx', 'xls', 'csv'])}
                    >
                      <FolderOpen className="h-4 w-4" />
                      <span className="ms-2">فتح</span>
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Audit Section */}
      <Card className="shadow-sm mt-6">
        <CardContent className="py-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              {!s.canRunAudit ? (
                <p className="text-slate-500">⚠️ يجب رفع ملف المشتركين والقراءات أولاً</p>
              ) : s.stats?.auditRecords ? (
                <p className="text-green-600 font-medium">✅ تم التدقيق - {s.stats.auditRecords.toLocaleString('en-US')} قراءة</p>
              ) : (
                <p className="text-blue-600">جاهز للتدقيق</p>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={s.clearData}>
                <Trash2 className="h-4 w-4 me-1" />
                مسح
              </Button>
              {s.canRunAudit && !s.stats?.auditRecords && (
                <Button className="bg-green-600 hover:bg-green-700" onClick={s.runAudit} disabled={s.loading}>
                  {s.loading ? <Loader2 className="h-5 w-5 animate-spin ms-2" /> : <ClipboardCheck className="h-5 w-5 ms-2" />}
                  بدء التدقيق
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  )
}

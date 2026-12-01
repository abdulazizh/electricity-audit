'use client'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  BarChart3,
  ClipboardCheck,
  Database,
  Eye,
  FileText,
  Receipt,
  Upload,
} from 'lucide-react'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { ImportTab } from '@/components/dashboard/ImportTab'
import { MasterTab } from '@/components/dashboard/MasterTab'
import { CobillTab } from '@/components/dashboard/CobillTab'
import { OutputTab } from '@/components/dashboard/OutputTab'
import { InputsTab } from '@/components/dashboard/InputsTab'
import { StatsTab } from '@/components/dashboard/StatsTab'
import { AuditTab } from '@/components/dashboard/AuditTab'
import { useDashboard } from '@/hooks/use-dashboard'

export default function Home() {
  const s = useDashboard()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <DashboardHeader stats={s.stats} error={s.error} success={s.success} wide={s.activeTab === 'audit'} />

      <main className={`px-4 py-6 ${s.activeTab === 'audit' ? 'w-full' : 'max-w-7xl mx-auto'}`}>
        <Tabs value={s.activeTab} onValueChange={s.setActiveTab} className="space-y-4">
          <TabsList className="bg-white border shadow-sm flex flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="import" className="gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white">
              <Upload className="h-4 w-4" />
              استيراد
            </TabsTrigger>
            <TabsTrigger value="master" className="gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white" disabled={!s.hasMasterData}>
              <Database className="h-4 w-4" />
              المشتركين ({s.stats?.master?.toLocaleString('en-US') || 0})
            </TabsTrigger>
            <TabsTrigger value="cobill" className="gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white" disabled={!s.hasCobillData}>
              <Receipt className="h-4 w-4" />
              الفواتير ({s.stats?.cobill?.toLocaleString('en-US') || 0})
            </TabsTrigger>
            <TabsTrigger value="output" className="gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white" disabled={!s.hasOutputData}>
              <FileText className="h-4 w-4" />
              الخرج ({s.stats?.output?.toLocaleString('en-US') || 0})
            </TabsTrigger>
            <TabsTrigger value="inputs" className="gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white" disabled={!s.hasInputData}>
              <Eye className="h-4 w-4" />
              القراءات ({s.stats?.input?.toLocaleString('en-US') || 0})
            </TabsTrigger>
            <TabsTrigger value="stats" className="gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white" disabled={!s.hasInputData && !s.hasMasterData}>
              <BarChart3 className="h-4 w-4" />
              إحصائيات
            </TabsTrigger>
            <TabsTrigger value="audit" className="gap-2 data-[state=active]:bg-blue-600 data-[state=active]:text-white" disabled={!s.stats?.auditRecords}>
              <ClipboardCheck className="h-4 w-4" />
              التدقيق
            </TabsTrigger>
          </TabsList>

          <TabsContent value="import"><ImportTab s={s} /></TabsContent>
          <TabsContent value="master"><MasterTab s={s} /></TabsContent>
          <TabsContent value="cobill"><CobillTab s={s} /></TabsContent>
          <TabsContent value="output"><OutputTab s={s} /></TabsContent>
          <TabsContent value="inputs"><InputsTab s={s} /></TabsContent>
          <TabsContent value="stats"><StatsTab s={s} /></TabsContent>
          <TabsContent value="audit"><AuditTab s={s} /></TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

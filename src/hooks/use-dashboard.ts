'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { appendFileToForm, getElectronAPI } from '@/lib/dashboard/electron'
import type { ImportFile } from '@/lib/dashboard/electron'
import type {
  AuditRecord,
  AuditStats,
  CobillRecord,
  InputRecord,
  MasterRecord,
  MasterStats,
  MDBPreview,
  OutputRecord,
  Pagination,
  Stats,
} from '@/lib/dashboard/types'

const emptyPagination: Pagination = { page: 1, limit: 50, total: 0, totalPages: 0 }

function computeAuditStats(records: AuditRecord[]): AuditStats {
  return {
    total: records.length,
    accepted: records.filter(r => r.statusCode === 0).length,
    needsReview: records.filter(r => r.needsReview).length,
    high: records.filter(r => r.statusCode === 7).length,
    highRejected: records.filter(r => r.statusCode === 6).length,
    cycle: records.filter(r => r.statusCode === 8).length,
    correct: records.filter(r => r.verified === true).length,
    incorrect: records.filter(r => r.verified === false).length,
    undecided: records.filter(r => r.verified === null || r.verified === undefined).length,
    verifiedCorrect: records.filter(r => r.verified === true && r.manuallyVerified && r.needsReview).length,
    verifiedIncorrect: records.filter(r => r.verified === false && r.manuallyVerified && r.needsReview).length,
    pending: records.filter(r => r.verified === null && r.needsReview).length,
    duplicates: records.filter(r => r.isDuplicate).length,
  }
}

export function useDashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadingType, setUploadingType] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('import')

  // كلمة مرور اختيارية لملفات Access المشفرة (تُرسل مع كل عمليات الاستيراد والمعاينة)
  const [importPassword, setImportPassword] = useState('')

  // MDB Preview state
  const [mdbPreview, setMdbPreview] = useState<MDBPreview | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const [selectedFile, setSelectedFile] = useState<ImportFile | null>(null)

  // هل نعمل داخل تطبيق سطح المكتب (Electron)؟
  const [isElectron, setIsElectron] = useState(false)
  useEffect(() => {
    setIsElectron(Boolean((window as unknown as { electronAPI?: unknown }).electronAPI))
  }, [])

  // Refs
  const investDbInputRef = useRef<HTMLInputElement>(null)
  const inputFileRef = useRef<HTMLInputElement>(null)
  const masterInputRef = useRef<HTMLInputElement>(null)
  const cobillInputRef = useRef<HTMLInputElement>(null)
  const outputInputRef = useRef<HTMLInputElement>(null)
  const custtypeInputRef = useRef<HTMLInputElement>(null)
  const codremInputRef = useRef<HTMLInputElement>(null)
  const mdbPreviewInputRef = useRef<HTMLInputElement>(null)

  // Master state
  const [masterData, setMasterData] = useState<MasterRecord[]>([])
  const [masterPagination, setMasterPagination] = useState<Pagination>(emptyPagination)
  const [masterSearch, setMasterSearch] = useState('')
  const [masterStats, setMasterStats] = useState<MasterStats | null>(null)
  const [masterBySector, setMasterBySector] = useState<{ sector: number | null; count: number }[]>([])

  // Cobill state
  const [cobillData, setCobillData] = useState<CobillRecord[]>([])
  const [cobillPagination, setCobillPagination] = useState<Pagination>(emptyPagination)
  const [cobillSearch, setCobillSearch] = useState('')
  const [cobillStats, setCobillStats] = useState<{ total: number; avgConsum: string; avgLastRead: string } | null>(null)

  // Output state
  const [outputData, setOutputData] = useState<OutputRecord[]>([])
  const [outputPagination, setOutputPagination] = useState<Pagination>(emptyPagination)
  const [outputSearch, setOutputSearch] = useState('')
  const [outputStats, setOutputStats] = useState<{ total: number; avgConsum: string } | null>(null)
  const [outputByEmployee, setOutputByEmployee] = useState<{ name: string; count: number }[]>([])
  const [outputByType, setOutputByType] = useState<{ type: number; count: number }[]>([])
  const [outputEmployeeFilter, setOutputEmployeeFilter] = useState('all')
  const [outputTypeFilter, setOutputTypeFilter] = useState('all')
  const [outputSort, setOutputSort] = useState('accountNo')

  // Input state
  const [inputData, setInputData] = useState<InputRecord[]>([])
  const [inputPagination, setInputPagination] = useState<Pagination>(emptyPagination)
  const [inputSearch, setInputSearch] = useState('')
  const [inputEmployeeFilter, setInputEmployeeFilter] = useState('all')
  const [inputSort, setInputSort] = useState('readDate-desc')
  const [inputStats, setInputStats] = useState<{ total: number; withReadings: number; uniqueEmployees: number } | null>(null)
  const [byEmployee, setByEmployee] = useState<{ name: string; count: number }[]>([])

  // Audit state
  const [auditRecords, setAuditRecords] = useState<AuditRecord[]>([])
  const [auditPagination, setAuditPagination] = useState<Pagination>(emptyPagination)
  const [auditStats, setAuditStats] = useState<AuditStats | null>(null)
  const [auditFilter, setAuditFilter] = useState('all')
  const [auditSearch, setAuditSearch] = useState('')
  const [auditSort, setAuditSort] = useState('statusCode')

  // Load stats
  const loadStats = useCallback(async () => {
    try {
      const res = await fetch('/api/import')
      const data = await res.json()
      if (data.success) {
        setStats(data.stats)
      }
    } catch (e) {
      console.error('Error:', e)
    }
  }, [])

  // Upload file (من المتصفح) أو استيراده من مسار مباشر على القرص (نسخة سطح المكتب)
  const handleUpload = useCallback(async (file: ImportFile, tableType: string) => {
    if (!file) return

    setUploading(true)
    setUploadingType(tableType)
    setError(null)
    setSuccess(null)

    console.log('استيراد ملف:', file.name, 'الحجم:', file.size, 'النوع:', tableType)

    try {
      const formData = new FormData()
      appendFileToForm(formData, file)
      formData.append('tableType', tableType)
      if (importPassword) formData.append('password', importPassword)

      const res = await fetch('/api/import', { method: 'POST', body: formData })

      console.log('Response status:', res.status)

      if (!res.ok) {
        const text = await res.text()
        console.error('Error response:', text)
        setError(`خطأ ${res.status}: ${text}`)
        return
      }

      const data = await res.json()

      if (data.success) {
        setSuccess(data.message)
        loadStats()
      } else {
        setError(data.error || 'حدث خطأ')
      }
    } catch (e) {
      console.error('Upload error:', e)
      setError('حدث خطأ في الاتصال: ' + (e instanceof Error ? e.message : ''))
    } finally {
      setUploading(false)
      setUploadingType(null)
    }
  }, [loadStats, importPassword])

  // فتح ملف مباشرة من القرص عبر نافذة النظام (نسخة سطح المكتب فقط)
  const handleNativeOpen = useCallback(async (tableType: string, extensions: string[]) => {
    const api = getElectronAPI()
    if (!api) return
    try {
      const result = await api.openFileDialog(extensions)
      if (!result) return
      await handleUpload(result, tableType)
    } catch (e) {
      console.error('Native open error:', e)
      setError('تعذر فتح الملف من القرص: ' + (e instanceof Error ? e.message : ''))
    }
  }, [handleUpload])

  // استقبال أمر "فتح ملف" من قائمة ملف (Ctrl+O) في نسخة سطح المكتب
  useEffect(() => {
    const api = getElectronAPI()
    if (!api) return
    const unsubscribe = api.onMenuOpenFile(() => {
      handleNativeOpen('all', ['mdb', 'accdb', 'xlsx', 'xls'])
    })
    return unsubscribe
  }, [handleNativeOpen])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>, tableType: string) => {
    const file = e.target.files?.[0]
    if (file) {
      handleUpload(file, tableType)
      e.target.value = ''
    }
  }, [handleUpload])

  const triggerFileInput = useCallback((ref: React.RefObject<HTMLInputElement | null>) => {
    ref.current?.click()
  }, [])

  // Preview MDB file (مرفوع أو من القرص)
  const handleMDBPreview = useCallback(async (file: ImportFile) => {
    setPreviewing(true)
    setError(null)
    setMdbPreview(null)
    setSelectedFile(file)

    try {
      const formData = new FormData()
      appendFileToForm(formData, file)
      if (importPassword) formData.append('password', importPassword)

      const res = await fetch('/api/preview-mdb', { method: 'POST', body: formData })
      const data = await res.json()

      if (data.success) {
        setMdbPreview(data)
      } else {
        setError(data.error || 'حدث خطأ في قراءة الملف')
      }
    } catch (e) {
      setError('حدث خطأ في الاتصال')
    } finally {
      setPreviewing(false)
    }
  }, [importPassword])

  // Import from previewed MDB
  const handleMDBImport = useCallback(async () => {
    if (!selectedFile) return

    setUploading(true)
    setUploadingType('all')
    setError(null)
    setSuccess(null)

    try {
      const formData = new FormData()
      appendFileToForm(formData, selectedFile)
      formData.append('tableType', 'all')
      if (importPassword) formData.append('password', importPassword)

      const res = await fetch('/api/import', { method: 'POST', body: formData })
      const data = await res.json()

      if (data.success) {
        setSuccess(data.message)
        setMdbPreview(null)
        setSelectedFile(null)
        loadStats()
      } else {
        setError(data.error || 'حدث خطأ')
      }
    } catch (e) {
      setError('حدث خطأ في الاتصال')
    } finally {
      setUploading(false)
      setUploadingType(null)
    }
  }, [selectedFile, loadStats, importPassword])

  const handleMDBFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleMDBPreview(file)
      e.target.value = ''
    }
  }, [handleMDBPreview])

  // Load master data
  const loadMasterData = useCallback(async (page: number = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '50',
        search: masterSearch
      })

      const res = await fetch(`/api/master?${params}`)
      const data = await res.json()

      if (data.success) {
        setMasterData(data.data)
        setMasterPagination(data.pagination)
        setMasterStats(data.stats)
        setMasterBySector(data.bySector)
      }
    } catch (e) {
      console.error('Error:', e)
    } finally {
      setLoading(false)
    }
  }, [masterSearch])

  // Load cobill data
  const loadCobillData = useCallback(async (page: number = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '50',
        search: cobillSearch
      })

      const res = await fetch(`/api/cobill?${params}`)
      const data = await res.json()

      if (data.success) {
        setCobillData(data.data)
        setCobillPagination(data.pagination)
        setCobillStats(data.stats)
      }
    } catch (e) {
      console.error('Error:', e)
    } finally {
      setLoading(false)
    }
  }, [cobillSearch])

  // Load output data
  const loadOutputData = useCallback(async (page: number = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '50',
        search: outputSearch,
        enterName: outputEmployeeFilter === 'all' ? '' : outputEmployeeFilter,
        type: outputTypeFilter === 'all' ? '' : outputTypeFilter,
        sort: outputSort
      })

      const res = await fetch(`/api/output?${params}`)
      const data = await res.json()

      if (data.success) {
        setOutputData(data.data)
        setOutputPagination(data.pagination)
        setOutputStats(data.stats)
        setOutputByEmployee(data.byEmployee)
        setOutputByType(data.byType)
      }
    } catch (e) {
      console.error('Error:', e)
    } finally {
      setLoading(false)
    }
  }, [outputSearch, outputEmployeeFilter, outputTypeFilter, outputSort])

  // Load input data
  const loadInputData = useCallback(async (page: number = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '50',
        search: inputSearch,
        enterName: inputEmployeeFilter === 'all' ? '' : inputEmployeeFilter,
        sort: inputSort
      })

      const res = await fetch(`/api/inputs?${params}`)
      const data = await res.json()

      if (data.success) {
        setInputData(data.data)
        setInputPagination(data.pagination)
        setInputStats(data.stats)
        setByEmployee(data.byEmployee)
      }
    } catch (e) {
      console.error('Error:', e)
    } finally {
      setLoading(false)
    }
  }, [inputSearch, inputEmployeeFilter, inputSort])

  // Run audit
  const runAudit = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/audit', { method: 'POST' })
      const data = await res.json()

      if (data.success) {
        setSuccess(data.message)
        setAuditStats(data.stats)
        loadStats()
        setActiveTab('audit')
      } else {
        setError(data.error || 'حدث خطأ')
      }
    } catch (e) {
      setError('حدث خطأ في الاتصال')
    } finally {
      setLoading(false)
    }
  }, [loadStats])

  // Load audit data
  const loadAuditData = useCallback(async (page: number = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '100', // ترقيم لتجنب عرض آلاف الصفوف دفعة واحدة
        statusCode: auditFilter,
        search: auditSearch,
        sort: auditSort
      })

      const res = await fetch(`/api/audit?${params}`)
      const data = await res.json()

      if (data.success) {
        setAuditRecords(data.records)
        setAuditPagination(data.pagination)
        // الإحصائيات عامة (من الـ API) وليست خاصة بالصفحة الحالية
        if (data.stats) {
          setAuditStats(data.stats)
        } else if (data.records.length > 0) {
          setAuditStats(computeAuditStats(data.records))
        }
      }
    } catch (e) {
      console.error('Error:', e)
    } finally {
      setLoading(false)
    }
  }, [auditFilter, auditSearch, auditSort])

  // حفظ قرار المستخدم (صحيح/خاطئ) أو ملاحظة التحقيق لسجل واحد
  const updateAuditRecord = useCallback(async (
    id: string,
    patch: { verified?: boolean | null; notes?: string | null }
  ): Promise<boolean> => {
    try {
      const res = await fetch('/api/audit', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...patch }),
      })
      const data = await res.json()
      if (!data.success) {
        setError(data.error || 'حدث خطأ أثناء الحفظ')
        return false
      }
      const updated = data.record as AuditRecord
      const previous = auditRecords.find(r => r.id === id)
      const next = auditRecords.map(r => (r.id === id ? updated : r))
      setAuditRecords(next)
      setAuditStats(stats => {
        if (!stats || !previous) return stats
        const correctDelta = (updated.verified === true ? 1 : 0) - (previous.verified === true ? 1 : 0)
        const incorrectDelta = (updated.verified === false ? 1 : 0) - (previous.verified === false ? 1 : 0)
        const undecidedDelta = (updated.verified == null ? 1 : 0) - (previous.verified == null ? 1 : 0)
        const verifiedCorrectDelta = (updated.verified === true && updated.manuallyVerified && updated.needsReview ? 1 : 0)
          - (previous.verified === true && previous.manuallyVerified && previous.needsReview ? 1 : 0)
        const verifiedIncorrectDelta = (updated.verified === false && updated.manuallyVerified && updated.needsReview ? 1 : 0)
          - (previous.verified === false && previous.manuallyVerified && previous.needsReview ? 1 : 0)
        const pendingDelta = (updated.verified == null && updated.needsReview ? 1 : 0)
          - (previous.verified == null && previous.needsReview ? 1 : 0)
        return {
          ...stats,
          correct: stats.correct + correctDelta,
          incorrect: stats.incorrect + incorrectDelta,
          undecided: stats.undecided + undecidedDelta,
          verifiedCorrect: stats.verifiedCorrect + verifiedCorrectDelta,
          verifiedIncorrect: stats.verifiedIncorrect + verifiedIncorrectDelta,
          pending: stats.pending + pendingDelta,
        }
      })
      return true
    } catch (e) {
      console.error('Error:', e)
      setError('حدث خطأ أثناء الحفظ')
      return false
    }
  }, [auditRecords])

  // Clear data
  const clearData = useCallback(async () => {
    if (!confirm('هل أنت متأكد من حذف جميع البيانات؟')) return

    try {
      await fetch('/api/clear', { method: 'POST' })
      setSuccess('تم حذف جميع البيانات')
      loadStats()
      setInputData([])
      setMasterData([])
      setCobillData([])
      setOutputData([])
      setAuditRecords([])
      setAuditStats(null)
    } catch (e) {
      setError('حدث خطأ')
    }
  }, [loadStats])

  // Export
  const handleExport = useCallback(() => {
    const params = new URLSearchParams({ statusCode: auditFilter === 'all' ? '' : auditFilter })
    window.open(`/api/export-audit?${params}`, '_blank')
  }, [auditFilter])

  // Delete inputs
  const deleteInputs = useCallback(async () => {
    if (!confirm('هل أنت متأكد من حذف جميع القراءات؟ سيتم حذف سجلات التدقيق أيضاً.')) return

    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/delete-inputs', { method: 'POST' })
      const data = await res.json()

      if (data.success) {
        setSuccess(data.message)
        setInputData([])
        setAuditRecords([])
        setAuditStats(null)
        loadStats()
      } else {
        setError(data.error || 'حدث خطأ')
      }
    } catch (e) {
      setError('حدث خطأ في الاتصال')
    } finally {
      setLoading(false)
    }
  }, [loadStats])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  // Load data when tabs change
  useEffect(() => {
    if (activeTab === 'master' && stats?.master) {
      loadMasterData(1)
    }
  }, [activeTab, stats?.master, loadMasterData])

  useEffect(() => {
    if (activeTab === 'cobill' && stats?.cobill) {
      loadCobillData(1)
    }
  }, [activeTab, stats?.cobill, loadCobillData])

  useEffect(() => {
    if (activeTab === 'output' && stats?.output) {
      loadOutputData(1)
    }
  }, [activeTab, stats?.output, loadOutputData])

  // Reload output when sort changes
  useEffect(() => {
    if (activeTab === 'output' && stats?.output) {
      const timer = setTimeout(() => {
        loadOutputData(1)
      }, 300)
      return () => clearTimeout(timer)
    }
  }, [outputSort])

  useEffect(() => {
    if (activeTab === 'inputs' && stats?.input) {
      loadInputData(1)
    }
  }, [activeTab, stats?.input, loadInputData])

  useEffect(() => {
    if (activeTab === 'audit' && stats?.auditRecords) {
      loadAuditData(1)
    }
  }, [activeTab, stats?.auditRecords, loadAuditData])

  // Reload audit when search or sort changes
  useEffect(() => {
    if (activeTab === 'audit' && stats?.auditRecords) {
      const timer = setTimeout(() => {
        loadAuditData(1)
      }, 300) // debounce 300ms
      return () => clearTimeout(timer)
    }
  }, [auditSearch, auditSort])

  const hasMasterData = Boolean(stats?.master && stats.master > 0)
  const hasCobillData = Boolean(stats?.cobill && stats.cobill > 0)
  const hasOutputData = Boolean(stats?.output && stats.output > 0)
  const hasInputData = Boolean(stats?.input && stats.input > 0)
  const canRunAudit = Boolean(hasInputData && hasMasterData)

  return {
    // common
    stats, loading, uploading, uploadingType, error, success,
    setError, setSuccess, activeTab, setActiveTab,
    hasMasterData, hasCobillData, hasOutputData, hasInputData, canRunAudit,
    loadStats, clearData, runAudit, handleExport,

    // import
    importPassword, setImportPassword,
    mdbPreview, previewing, selectedFile, isElectron,
    investDbInputRef, inputFileRef, masterInputRef, cobillInputRef,
    outputInputRef, custtypeInputRef, codremInputRef, mdbPreviewInputRef,
    handleFileChange, triggerFileInput, handleNativeOpen,
    handleMDBPreview, handleMDBImport, handleMDBFileChange,

    // master
    masterData, masterPagination, masterSearch, setMasterSearch,
    masterStats, masterBySector, loadMasterData,

    // cobill
    cobillData, cobillPagination, cobillSearch, setCobillSearch, cobillStats, loadCobillData,

    // output
    outputData, outputPagination, outputSearch, setOutputSearch,
    outputStats, outputByEmployee, outputByType,
    outputEmployeeFilter, setOutputEmployeeFilter,
    outputTypeFilter, setOutputTypeFilter,
    outputSort, setOutputSort, loadOutputData,

    // inputs
    inputData, inputPagination, inputSearch, setInputSearch,
    inputEmployeeFilter, setInputEmployeeFilter, inputStats, byEmployee,
    inputSort, setInputSort, loadInputData, deleteInputs,

    // audit
    auditRecords, auditPagination, auditStats,
    auditFilter, setAuditFilter, auditSearch, setAuditSearch,
    auditSort, setAuditSort, loadAuditData, updateAuditRecord,
  }
}

export type DashboardState = ReturnType<typeof useDashboard>

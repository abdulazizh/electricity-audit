/* دعم تطبيق سطح المكتب (Electron) */

// ملف يمكن أن يكون مرفوعًا من المتصفح (File) أو مفتوحًا من القرص مباشرة (NativeFile)
export type ImportFile = File | { path: string; name: string; size: number }

export interface ElectronAPI {
  isElectron: boolean
  platform: string
  openFileDialog: (extensions: string[]) => Promise<{ path: string; name: string; size: number } | null>
  onMenuOpenFile: (callback: () => void) => () => void
}

export function getElectronAPI(): ElectronAPI | null {
  if (typeof window === 'undefined') return null
  const api = (window as unknown as { electronAPI?: ElectronAPI }).electronAPI
  return api && api.isElectron ? api : null
}

// إضافة الملف إلى النموذج سواء كان مرفوعًا أو مسارًا مباشرًا على القرص
export function appendFileToForm(formData: FormData, file: ImportFile) {
  if (file instanceof File) {
    formData.append('file', file)
  } else {
    formData.append('filePath', file.path)
    formData.append('fileName', file.name)
  }
}

'use strict';

/**
 * جسر آمن بين واجهة التطبيق والعملية الرئيسية (contextIsolation مفعّل)
 * يكشف واجهة محدودة فقط: فتح ملفات من القرص ومعلومات التطبيق
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  platform: process.platform,

  /** فتح نافذة اختيار ملف من القرص. يعيد { path, name, size } أو null عند الإلغاء */
  openFileDialog: (extensions) => ipcRenderer.invoke('dialog:openFile', extensions),

  /** معلومات التطبيق (الإصدار، مسار البيانات ...) */
  getAppInfo: () => ipcRenderer.invoke('app:getInfo'),

  /** فتح مجلد يحتوي ملفًا في مستكشف الملفات */
  showItemInFolder: (targetPath) => ipcRenderer.invoke('shell:showItemInFolder', targetPath),

  /** الاشتراك في أمر "فتح ملف" من قائمة ملف (Ctrl+O). يعيد دالة إلغاء الاشتراك */
  onMenuOpenFile: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('menu:open-file', listener);
    return () => ipcRenderer.removeListener('menu:open-file', listener);
  },
});

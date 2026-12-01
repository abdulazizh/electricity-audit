'use strict';

/**
 * العملية الرئيسية لتطبيق "تدقيق الكهرباء" (Electron)
 * - تشغّل خادم Next.js المستقل (standalone) كعملية فرعية على منفذ محلي
 * - تفتح نافذة تطبيق تشير إلى الخادم المحلي
 * - تدير قاعدة بيانات SQLite في مجلد بيانات المستخدم (AppData)
 * - تتيح فتح ملفات MDB/Excel مباشرة من القرص عبر نافذة النظام
 */

const { app, BrowserWindow, Menu, dialog, ipcMain, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const net = require('net');
const { spawn } = require('child_process');

const APP_NAME = 'تدقيق الكهرباء';
const APP_ID = 'com.abdulizizh.electricityaudit';

const isDev = !app.isPackaged;
// وضع التطوير: تشغيل مع خادم next dev خارجي (bun run dev) بدون بناء
const devMode = isDev && process.argv.includes('--dev');
const DEV_URL = process.env.ELECTRON_START_URL || 'http://127.0.0.1:3000';

let mainWindow = null;
let serverProcess = null;
let serverPort = 0;
let serverStartAttempts = 0;
const MAX_SERVER_ATTEMPTS = 3;

function log(...args) {
  console.log('[main]', ...args);
}

/* ---------- المسارات ---------- */

const dataDir = () => path.join(app.getPath('userData'), 'data');
const dbPath = () => path.join(dataDir(), 'custom.db');
const uploadsDir = () => path.join(app.getPath('userData'), 'uploads');

const serverDir = () =>
  isDev
    ? path.join(__dirname, '..', '.next', 'standalone')
    : path.join(process.resourcesPath, 'app-server');

const blankDbSource = () =>
  isDev
    ? path.join(__dirname, '..', 'resources-template', 'blank.db')
    : path.join(process.resourcesPath, 'blank.db');

/* ---------- تهيئة البيانات ---------- */

function ensureDataFiles() {
  fs.mkdirSync(dataDir(), { recursive: true });
  fs.mkdirSync(uploadsDir(), { recursive: true });
  if (!fs.existsSync(dbPath())) {
    const src = blankDbSource();
    if (!fs.existsSync(src)) {
      dialog.showErrorBox(APP_NAME, 'ملف قاعدة البيانات الأولي غير موجود في موارد التطبيق.');
      app.quit();
      return;
    }
    fs.copyFileSync(src, dbPath());
    log('تم إنشاء قاعدة البيانات في:', dbPath());
  }
}

/* ---------- تشغيل الخادم ---------- */

function findFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

function startServer(port) {
  const dir = serverDir();
  const serverJs = path.join(dir, 'server.js');

  if (!fs.existsSync(serverJs)) {
    dialog.showErrorBox(
      APP_NAME,
      'لم يتم العثور على ملفات الخادم (server.js).\n\n' +
        (isDev
          ? 'شغّل أولاً: bun run build'
          : 'التثبيت غير مكتمل، أعد تثبيت التطبيق.')
    );
    app.quit();
    return null;
  }

  const env = Object.assign({}, process.env, {
    ELECTRON_RUN_AS_NODE: '1',
    NODE_ENV: 'production',
    PORT: String(port),
    HOSTNAME: '127.0.0.1',
    DATABASE_URL: 'file:' + dbPath().replace(/\\/g, '/'),
    AUDIT_UPLOADS_DIR: uploadsDir(),
    ELECTRON_APP: '1',
    // اعتماديات الخادم في server_modules (أعيدت تسميها لتجاوز مرشح electron-builder)
    NODE_PATH: path.join(dir, 'server_modules'),
  });

  log('تشغيل الخادم من:', serverJs, 'على المنفذ', port);

  const child = spawn(process.execPath, [serverJs], {
    env,
    cwd: dir,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  const pipeStream = (stream, tag) => {
    let buffer = '';
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
      buffer += chunk;
      let idx;
      while ((idx = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, idx).trim();
        if (line) log(tag, line);
        buffer = buffer.slice(idx + 1);
      }
    });
  };
  pipeStream(child.stdout, '[server]');
  pipeStream(child.stderr, '[server:err]');

  child.on('error', (err) => log('خطأ في تشغيل الخادم:', err.message));

  child.on('exit', (code) => {
    log('توقف الخادم برمز:', code);
    if (app.isQuitting || !mainWindow || mainWindow.isDestroyed()) return;
    if (serverStartAttempts < MAX_SERVER_ATTEMPTS) {
      serverStartAttempts += 1;
      log(`إعادة تشغيل الخادم (محاولة ${serverStartAttempts}/${MAX_SERVER_ATTEMPTS})...`);
      setTimeout(() => {
        serverProcess = startServer(port);
      }, 1000);
    } else {
      dialog.showErrorBox(APP_NAME, 'توقف الخادم الداخلي عن العمل عدة مرات.\nسيتم إغلاق التطبيق.');
      app.quit();
    }
  });

  return child;
}

function stopServer() {
  if (!serverProcess || serverProcess.killed) return;
  if (process.platform === 'win32') {
    try {
      spawn('taskkill', ['/pid', String(serverProcess.pid), '/T', '/F'], { windowsHide: true });
    } catch (e) {
      log('تعذر إيقاف الخادم:', e.message);
    }
  } else {
    try {
      serverProcess.kill('SIGTERM');
    } catch (e) {
      log('تعذر إيقاف الخادم:', e.message);
    }
  }
  serverProcess = null;
}

function waitForServer(port, timeoutMs = 60000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(
        { host: '127.0.0.1', port, path: '/', timeout: 2500 },
        (res) => {
          res.resume();
          resolve();
        }
      );
      req.on('error', () => retry());
      req.on('timeout', () => {
        req.destroy();
        retry();
      });
    };
    const retry = () => {
      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error('انتهت مهلة انتظار الخادم الداخلي'));
      } else {
        setTimeout(attempt, 300);
      }
    };
    attempt();
  });
}

/* ---------- القوائم والنافذة ---------- */

function buildMenu() {
  const template = [
    {
      label: 'ملف',
      submenu: [
        {
          label: 'فتح ملف من القرص…',
          accelerator: 'CmdOrCtrl+O',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('menu:open-file');
            }
          },
        },
        { type: 'separator' },
        {
          label: 'خروج',
          accelerator: 'Alt+F4',
          click: () => app.quit(),
        },
      ],
    },
    {
      label: 'عرض',
      submenu: [
        { label: 'تحديث', accelerator: 'F5', click: () => mainWindow && mainWindow.reload() },
        { label: 'ملء الشاشة', role: 'togglefullscreen' },
        { label: 'تكبير', role: 'zoomIn' },
        { label: 'تصغير', role: 'zoomOut' },
        { label: 'الحجم الأصلي', role: 'resetZoom' },
        { type: 'separator' },
        { label: 'أدوات المطور', role: 'toggleDevTools' },
      ],
    },
    {
      label: 'مساعدة',
      submenu: [
        {
          label: 'حول التطبيق',
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'حول التطبيق',
              message: APP_NAME,
              detail:
                'نظام تدقيق ومتابعة قراءات عدادات الكهرباء\n' +
                'الإصدار: ' + app.getVersion() + '\n' +
                'مسار البيانات: ' + app.getPath('userData'),
              buttons: ['حسناً'],
              defaultId: 0,
            });
          },
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 940,
    minWidth: 1024,
    minHeight: 680,
    title: APP_NAME,
    backgroundColor: '#f8fafc',
    icon:
      process.platform === 'win32'
        ? path.join(__dirname, 'icons', 'icon.ico')
        : path.join(__dirname, 'icons', 'icon.png'),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.maximize();
  });

  // فتح الروابط الخارجية في المتصفح الافتراضي بدلاً من نافذة جديدة
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  // حوار حفظ عند تنزيل ملفات التصدير (Excel وغيرها)
  session.defaultSession.on('will-download', (event, item) => {
    const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
    const defaultPath = path.join(app.getPath('downloads'), item.getFilename());
    const result = dialog.showSaveDialogSync(win, {
      title: 'حفظ الملف',
      defaultPath,
    });
    if (result) {
      item.setSavePath(result);
    } else {
      event.preventDefault();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  const url = devMode ? DEV_URL : `http://127.0.0.1:${serverPort}`;
  log('تحميل النافذة:', url);
  mainWindow.loadURL(url).catch((err) => {
    dialog.showErrorBox(APP_NAME, 'تعذر تحميل الواجهة: ' + err.message);
  });
}

/* ---------- IPC ---------- */

ipcMain.handle('dialog:openFile', async (event, extensions) => {
  const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
  const exts =
    Array.isArray(extensions) && extensions.length > 0
      ? extensions
      : ['mdb', 'accdb', 'xlsx', 'xls', 'csv'];

  const result = await dialog.showOpenDialog(win, {
    title: 'فتح ملف بيانات',
    properties: ['openFile'],
    filters: [
      { name: 'ملفات البيانات (*.' + exts.join(', *.') + ')', extensions: exts },
      { name: 'كل الملفات', extensions: ['*'] },
    ],
  });

  if (result.canceled || result.filePaths.length === 0) return null;
  const filePath = result.filePaths[0];
  try {
    const stat = fs.statSync(filePath);
    return { path: filePath, name: path.basename(filePath), size: stat.size };
  } catch (e) {
    log('تعذر قراءة الملف المحدد:', e.message);
    return null;
  }
});

ipcMain.handle('app:getInfo', () => ({
  name: APP_NAME,
  version: app.getVersion(),
  platform: process.platform,
  isElectron: true,
  userDataPath: app.getPath('userData'),
}));

ipcMain.handle('shell:showItemInFolder', (event, targetPath) => {
  if (typeof targetPath === 'string' && targetPath.length > 0) {
    shell.showItemInFolder(targetPath);
  }
});

/* ---------- دورة حياة التطبيق ---------- */

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  log('التطبيق يعمل بالفعل — إغلاق هذه النسخة.');
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.setAppUserModelId(APP_ID);

  app.whenReady().then(async () => {
    buildMenu();

    if (devMode) {
      // في وضع التطوير نفترض أن next dev يعمل على المنفذ 3000
      createWindow();
      return;
    }

    ensureDataFiles();
    serverPort = await findFreePort();
    serverProcess = startServer(serverPort);
    if (!serverProcess) return;

    try {
      await waitForServer(serverPort);
      serverStartAttempts = 0;
    } catch (e) {
      dialog.showErrorBox(APP_NAME, 'فشل تشغيل الخادم الداخلي:\n' + e.message);
      app.quit();
      return;
    }

    createWindow();
  });

  app.on('before-quit', () => {
    app.isQuitting = true;
  });

  app.on('will-quit', () => {
    stopServer();
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}

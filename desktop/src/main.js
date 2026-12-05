import { app, BrowserWindow, Menu, screen, session, shell } from 'electron'
import { fileURLToPath } from 'node:url'
import { loadBounds, saveBounds, serverUrl } from './config.js'

const BASE = serverUrl()
const ORIGIN = new URL(BASE).origin
const START = `${BASE}/moderator`
const STAFF_PATHS = ['/login', '/reset', '/moderator', '/organization', '/akimat', '/admin', '/reports', '/api/']
const OFFLINE = fileURLToPath(new URL('./offline.html', import.meta.url))
const ICON = fileURLToPath(new URL('./icon.png', import.meta.url))

let win = null

function isStaffUrl(url) {
  try {
    const parsed = new URL(url)
    return parsed.origin === ORIGIN && STAFF_PATHS.some((path) => parsed.pathname === path || parsed.pathname.startsWith(`${path.replace(/\/$/, '')}/`))
  } catch {
    return false
  }
}

function openOutside(url) {
  if (/^https?:\/\//.test(url)) shell.openExternal(url)
}

function onScreen(bounds) {
  return screen.getAllDisplays().some(({ workArea }) =>
    bounds.x >= workArea.x - 50 && bounds.y >= workArea.y - 50 &&
    bounds.x < workArea.x + workArea.width && bounds.y < workArea.y + workArea.height)
}

function showOffline() {
  win?.loadFile(OFFLINE, { query: { url: BASE } })
}

function createWindow() {
  const saved = loadBounds()
  win = new BrowserWindow({
    width: saved?.width ?? 1440,
    height: saved?.height ?? 900,
    ...(saved && Number.isFinite(saved.x) && onScreen(saved) ? { x: saved.x, y: saved.y } : {}),
    minWidth: 1024,
    minHeight: 680,
    title: 'Snappo',
    icon: ICON,
    show: false,
    backgroundColor: '#2e2c2e',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
    },
  })
  if (saved?.maximized) win.maximize()

  win.once('ready-to-show', () => win.show())
  win.on('close', () => saveBounds({ ...win.getNormalBounds(), maximized: win.isMaximized() }))
  win.on('closed', () => {
    win = null
  })

  const contents = win.webContents
  contents.setWindowOpenHandler(({ url }) => {
    if (isStaffUrl(url)) return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, backgroundColor: '#2e2c2e' } }
    openOutside(url)
    return { action: 'deny' }
  })
  contents.on('will-navigate', (event, url) => {
    if (url.startsWith('file://') || isStaffUrl(url)) return
    event.preventDefault()
    if (new URL(url).origin === ORIGIN) contents.loadURL(START)
    else openOutside(url)
  })
  contents.on('did-navigate-in-page', (_event, url) => {
    if (new URL(url).origin === ORIGIN && !isStaffUrl(url)) contents.loadURL(START)
  })
  contents.on('did-fail-load', (_event, code, _description, url, isMainFrame) => {
    if (isMainFrame && code !== -3 && !url.startsWith('file://')) showOffline()
  })
  contents.on('render-process-gone', () => showOffline())
  contents.on('page-title-updated', (event) => {
    event.preventDefault()
    win?.setTitle('Snappo')
  })

  contents.loadURL(START)
}

function buildMenu() {
  const reload = () => win?.webContents.loadURL(START)
  return Menu.buildFromTemplate([
    {
      label: 'Snappo',
      submenu: [
        { label: 'Басты панель', accelerator: 'CmdOrCtrl+Shift+H', click: reload },
        { label: 'Қайта жүктеу', accelerator: 'CmdOrCtrl+R', click: () => win?.webContents.reload() },
        { label: 'Басып шығару', accelerator: 'CmdOrCtrl+P', click: () => win?.webContents.print() },
        { type: 'separator' },
        { label: 'Шығу', accelerator: 'CmdOrCtrl+Q', role: 'quit' },
      ],
    },
    {
      label: 'Өңдеу',
      submenu: [
        { label: 'Болдырмау', role: 'undo' },
        { label: 'Қайталау', role: 'redo' },
        { type: 'separator' },
        { label: 'Қиып алу', role: 'cut' },
        { label: 'Көшіру', role: 'copy' },
        { label: 'Қою', role: 'paste' },
        { label: 'Барлығын белгілеу', role: 'selectAll' },
      ],
    },
    {
      label: 'Көрініс',
      submenu: [
        { label: 'Артқа', accelerator: 'Alt+Left', click: () => win?.webContents.navigationHistory.goBack() },
        { label: 'Алға', accelerator: 'Alt+Right', click: () => win?.webContents.navigationHistory.goForward() },
        { type: 'separator' },
        { label: 'Үлкейту', role: 'zoomIn' },
        { label: 'Кішірейту', role: 'zoomOut' },
        { label: 'Қалыпты өлшем', role: 'resetZoom' },
        { type: 'separator' },
        { label: 'Толық экран', role: 'togglefullscreen' },
        ...(app.isPackaged ? [] : [{ label: 'Әзірлеуші құралдары', role: 'toggleDevTools' }]),
      ],
    },
  ])
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!win) return
    if (win.isMinimized()) win.restore()
    win.focus()
  })

  app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) => {
      callback(['clipboard-sanitized-write', 'fullscreen'].includes(permission))
    })
    Menu.setApplicationMenu(buildMenu())
    createWindow()
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}

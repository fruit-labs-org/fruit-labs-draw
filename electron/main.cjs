const { app, BrowserWindow, Menu, protocol, session, shell, ipcMain } = require("electron");
const fs = require("fs/promises");
const path = require("path");

const bridge = require("./bridge.cjs");
const agents = require("./agents.cjs");
const exporter = require("./exporter.cjs");
const openArgs = require("./open-args.cjs");

app.setName("Fruit Draw");
if (process.env.FRUIT_DRAW_DATA) app.setPath("userData", process.env.FRUIT_DRAW_DATA);
// One app per data folder: a second copy would lock the boards and take over the agent
// socket. It hands its file to the first copy (see "second-instance") and closes.
const FIRST = app.requestSingleInstanceLock();
if (!FIRST) app.quit();
const HIDDEN = process.env.FRUIT_DRAW_HIDDEN === "1"; // automated tests
const DIST = path.join(__dirname, "..", "dist");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
].join("; ");

// The font-shrinking worker needs eval. It has no page access and no network.
const WORKER_CSP = "default-src 'self'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'";

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

let win = null;
let ready = false;
let queuedFile = openArgs(process.argv, process.cwd());

const sendFile = async (file) => {
  if (!ready || !win) {
    queuedFile = file;
    return;
  }
  try {
    win.webContents.send("open-file", path.basename(file), await fs.readFile(file, "utf8"));
  } catch (error) {
    console.error("could not read", file, error);
  }
};

// Everything is served from the bundle; any other request is refused.
const lockDownNetwork = () => {
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    callback({ cancel: !/^(app|data|blob|devtools):/.test(details.url) });
  });
  protocol.handle("app", async (request) => {
    const { pathname } = new URL(request.url);
    const print = exporter.page(pathname);
    if (print) return new Response(print, { headers: { "Content-Type": MIME[".html"], "Content-Security-Policy": CSP } });
    const file = path.join(DIST, decodeURIComponent(pathname === "/" ? "/index.html" : pathname));
    if (!file.startsWith(DIST + path.sep)) {
      return new Response("forbidden", { status: 403 });
    }
    // Read from disk directly: net.fetch("file:") would be caught by the block above.
    try {
      return new Response(await fs.readFile(file), {
        headers: {
          "Content-Type": MIME[path.extname(file)] || "application/octet-stream",
          "Content-Security-Policy": /^\/assets\/subset-worker/.test(pathname) ? WORKER_CSP : CSP,
        },
      });
    } catch {
      return new Response("not found", { status: 404 });
    }
  });
};

const createWindow = () => {
  ready = false;
  win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: "Fruit Draw",
    ...(process.platform === "linux" && { icon: path.join(__dirname, "..", "build", "icon.png") }),
    show: !HIDDEN,
    titleBarStyle: "default",
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), spellcheck: false, backgroundThrottling: !HIDDEN },
  });
  // Links in a drawing open in the real browser, only when clicked.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?|mailto):/.test(url)) {
      shell.openExternal(url);
    }
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.on("closed", () => {
    win = null;
    ready = false;
  });
  win.loadURL("app://bundle/index.html");
};

ipcMain.on("renderer-ready", () => {
  ready = true;
  if (queuedFile) {
    const file = queuedFile;
    queuedFile = null;
    sendFile(file);
  }
});

app.on("open-file", (event, file) => {
  event.preventDefault();
  sendFile(file);
  if (app.isReady() && !win) {
    createWindow();
  }
});

app.on("second-instance", (_event, argv, cwd) => {
  const file = openArgs(argv, cwd);
  if (file) sendFile(file);
  if (!app.isReady()) return;
  if (!win) createWindow();
  else if (!HIDDEN) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(() => {
  if (!FIRST) return;
  lockDownNetwork();
  // A packaged app takes its icon from the bundle.
  if (!app.isPackaged && app.dock && !HIDDEN) app.dock.setIcon(path.join(__dirname, "..", "build", "icon-dock.png"));
  // No View menu: its zoom shortcuts would override the canvas zoom.
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([{ role: "appMenu" }, { role: "editMenu" }, { role: "windowMenu" }]),
  );
  bridge.setup(() => win);
  agents.setup();
  exporter.setup(() => win);
  createWindow();
  app.on("activate", () => win || createWindow());
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

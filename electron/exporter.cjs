// Saving exports: Mermaid text, and PDF printed from the board's own SVG.
const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const fs = require("fs/promises");
const path = require("path");

let printing = null;
exports.page = (pathname) => (pathname === "/__print" ? printing : null);

const choose = async (win, name) => {
  const safe = path.basename(String(name));
  if (process.env.FRUIT_DRAW_EXPORT_DIR) return path.join(process.env.FRUIT_DRAW_EXPORT_DIR, safe); // tests
  const { filePath } = await dialog.showSaveDialog(win, { defaultPath: safe });
  return filePath;
};

const toPdf = async (svg, width, height) => {
  // PDF pages cannot be larger than 200 inches.
  const scale = Math.min(1, 19000 / Math.max(width, height));
  const [w, h] = [Math.ceil(width * scale), Math.ceil(height * scale)];
  printing = `<!doctype html><meta charset="utf-8"><style>@page{margin:0}html,body{margin:0}svg{display:block;width:${w}px;height:${h}px}</style>${svg}`;
  const page = new BrowserWindow({ show: false, webPreferences: { javascript: false } });
  try {
    await page.loadURL("app://bundle/__print");
    await new Promise((resolve) => setTimeout(resolve, 400)); // embedded fonts
    return await page.webContents.printToPDF({
      printBackground: true,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      pageSize: { width: Math.max(w / 96, 1), height: Math.max((h + 1) / 96, 1) },
    });
  } finally {
    page.destroy();
    printing = null;
  }
};

// Agents save into one folder and can read only drawings and pictures.
const READABLE = { ".fruitdraw": "application/json", ".fdraw": "application/json", ".fboard": "application/json", ".excalidraw": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".svg": "image/svg+xml" };

const agentFile = async (name) => {
  const dir = process.env.FRUIT_DRAW_EXPORT_DIR || path.join(app.getPath("documents"), "Fruit Draw");
  await fs.mkdir(dir, { recursive: true });
  const { name: base, ext } = path.parse(path.basename(String(name)));
  // Never overwrite something already there.
  for (let n = 1; ; n++) {
    const file = path.join(dir, `${base}${n > 1 ? ` ${n}` : ""}${ext}`);
    if (!(await fs.access(file).then(() => true, () => false))) return file;
  }
};

const readForAgent = async (file) => {
  const type = READABLE[path.extname(String(file)).toLowerCase()];
  if (!type || !path.isAbsolute(String(file))) throw new Error("give the full path of a .fruitdraw file or a picture");
  if ((await fs.stat(file)).size > 15e6) throw new Error("that file is too large");
  const bytes = await fs.readFile(file);
  return { mimeType: type, dataURL: `data:${type};base64,${bytes.toString("base64")}`, text: type === "application/json" ? bytes.toString("utf8") : "" };
};

exports.setup = (getWindow) => {
  ipcMain.handle("agent:read-file", (_event, file) => readForAgent(file));
  ipcMain.handle("agent:write", async (_event, name, data) => {
    const file = await agentFile(name);
    await fs.writeFile(file, data);
    return file;
  });
  ipcMain.handle("agent:write-pdf", async (_event, name, svg, width, height) => {
    const file = await agentFile(name);
    await fs.writeFile(file, await toPdf(String(svg), Number(width), Number(height)));
    return file;
  });
  ipcMain.handle("export:text", async (_event, name, text) => {
    const file = await choose(getWindow(), name);
    if (file) await fs.writeFile(file, String(text), "utf8");
    return !!file;
  });
  ipcMain.handle("export:pdf", async (_event, name, svg, width, height) => {
    const file = await choose(getWindow(), name);
    if (file) await fs.writeFile(file, await toPdf(String(svg), Number(width), Number(height)));
    return !!file;
  });
};

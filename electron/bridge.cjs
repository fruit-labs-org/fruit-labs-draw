// Private local socket between the MCP server and the board. No network port.
const { app, ipcMain } = require("electron");
const fs = require("fs");
const net = require("net");
const path = require("path");
const launcher = require("./launcher.cjs");

const pending = new Map();
let server = null;
let counter = 0;

const socketPath = () =>
  process.platform === "win32"
    ? "\\\\.\\pipe\\fruit-draw-" + require("os").userInfo().username
    : path.join(app.getPath("userData"), "agent.sock");
const configPath = () => path.join(app.getPath("userData"), "agent.json");
const isEnabled = () => {
  try {
    return JSON.parse(fs.readFileSync(configPath(), "utf8")).enabled === true;
  } catch {
    return false;
  }
};

const start = (getWindow) => {
  if (server) return;
  fs.rmSync(socketPath(), { force: true });
  server = net.createServer((socket) => {
    let buffer = "";
    socket.setEncoding("utf8");
    socket.on("error", () => {});
    socket.on("data", async (chunk) => {
      buffer += chunk;
      if (buffer.length > 1e6) return socket.destroy();
      const end = buffer.indexOf("\n");
      if (end < 0) return;
      const line = buffer.slice(0, end);
      buffer = "";
      const send = (result) => socket.end(JSON.stringify(result) + "\n");
      try {
        const { method, params = {} } = JSON.parse(line);
        const win = getWindow();
        if (!win) return send({ error: "Open the Fruit Draw window first." });
        if (method === "look") {
          const image = await win.webContents.capturePage();
          return send({ image: image.resize({ width: 1000 }).toJPEG(70).toString("base64") });
        }
        const id = ++counter;
        const timer = setTimeout(() => finish(id, { text: "(no reply from the user yet)" }), 290000);
        pending.set(id, (result) => {
          clearTimeout(timer);
          send(result);
        });
        win.webContents.send("agent:request", { id, method, params });
      } catch (error) {
        send({ error: error.message });
      }
    });
  });
  server.listen(socketPath(), () => process.platform !== "win32" && fs.chmodSync(socketPath(), 0o600));
  server.on("error", (error) => console.error("agent socket failed", error));
};

const stop = () => {
  if (!server) return;
  server.close();
  server = null;
  fs.rmSync(socketPath(), { force: true });
};

const finish = (id, result) => {
  pending.get(id)?.(result);
  pending.delete(id);
};

exports.setup = (getWindow) => {
  const info = () => ({ enabled: isEnabled(), ...launcher() });
  ipcMain.handle("agent:info", info);
  ipcMain.handle("agent:set", (_event, enabled) => {
    fs.writeFileSync(configPath(), JSON.stringify({ enabled }));
    enabled ? start(getWindow) : stop();
    return info();
  });
  ipcMain.on("agent:reply", (_event, id, result) => finish(id, result));
  if (isEnabled()) start(getWindow);
  app.on("will-quit", stop);
};

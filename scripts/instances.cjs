// Opening files from the command line, and a second copy of the app. Uses real app processes
// in hidden windows with throwaway data, and reads the board through the agent socket.
const { spawn } = require("child_process");
const fs = require("fs");
const net = require("net");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");
const openArgs = require("../electron/open-args.cjs");

const root = path.join(__dirname, "..");
const dir = fs.mkdtempSync(path.join(fs.realpathSync(process.platform === "win32" ? os.tmpdir() : "/tmp"), "fd-inst-"));
const data = path.join(dir, "data");
const sock = process.platform === "win32" ? "\\\\.\\pipe\\fruit-draw-" + os.userInfo().username : path.join(data, "agent.sock");
const env = { ...process.env, FRUIT_DRAW_DATA: data, FRUIT_DRAW_HIDDEN: "1", FRUIT_DRAW_HOME: path.join(dir, "home") };
delete env.ELECTRON_RUN_AS_NODE;
fs.mkdirSync(data);
fs.writeFileSync(path.join(data, "agent.json"), '{"enabled":true}');
const drawing = (name, text) => {
  const file = path.join(dir, name);
  const base = { angle: 0, strokeColor: "#1e1e1e", backgroundColor: "transparent", fillStyle: "solid", strokeWidth: 2, strokeStyle: "solid", roughness: 1, opacity: 100, groupIds: [], frameId: null, roundness: null, seed: 1, version: 1, versionNonce: 1, isDeleted: false, boundElements: null, updated: 1, link: null, locked: false };
  fs.writeFileSync(file, JSON.stringify({ type: "fruitdraw", version: 2, elements: [{ ...base, id: "t1", type: "text", x: 50, y: 50, width: 200, height: 25, text, originalText: text, fontSize: 20, fontFamily: 5, textAlign: "left", verticalAlign: "top", containerId: null, autoResize: true, lineHeight: 1.25 }], appState: {}, files: {} }));
  return file;
};
const launch = (...args) => {
  const child = spawn(require("electron"), [root, ...args], { cwd: dir, env, stdio: "ignore" });
  child.done = new Promise((resolve) => child.on("exit", resolve));
  return child;
};
const read = () => new Promise((resolve) => {
  let reply = "";
  const socket = net.connect(sock, () => socket.write('{"method":"read"}\n'));
  socket.setTimeout(3000, () => socket.destroy());
  socket.on("data", (chunk) => (reply += chunk)).on("error", () => {}).on("close", () => resolve(reply));
});
const shows = async (text) => {
  for (const end = Date.now() + 40000; Date.now() < end; await new Promise((r) => setTimeout(r, 300))) if ((await read()).includes(text)) return true;
  return false;
};
let failed = 0;
const check = (name, ok) => { failed += ok ? 0 : 1; console.log(`${ok ? "PASS" : "FAIL"} ${name}`); };

(async () => {
  const abs = path.join(dir, "a b.fruitdraw");
  check("args: plain, relative, file:// and none", openArgs(["app", "--flag", abs], "/") === abs && openArgs(["app", "a b.fruitdraw"], dir) === abs
    && openArgs(["app", pathToFileURL(abs).href], "/") === abs && openArgs(["app", ".", "--x=y.fruitdraw"], dir) === null);
  const first = launch(drawing("first one.fruitdraw", "FIRST-FILE"));
  try {
    check("a file on the command line opens", await shows("FIRST-FILE"));
    const second = launch(path.basename(drawing("second.fruitdraw", "SECOND-FILE")));
    const code = await Promise.race([second.done, new Promise((r) => setTimeout(r, 20000, "still running"))]);
    if (code === "still running") second.kill();
    check("a second copy closes itself", code === 0);
    check("its file opens in the first copy", await shows("SECOND-FILE"));
    await Promise.race([launch().done, new Promise((r) => setTimeout(r, 20000))]);
    check("agents stay connected to the first copy", first.exitCode === null && (await read()).includes("SECOND-FILE"));
  } finally {
    first.kill();
    await first.done;
    fs.rmSync(dir, { recursive: true, force: true });
  }
  process.exit(failed ? 1 : 0);
})();

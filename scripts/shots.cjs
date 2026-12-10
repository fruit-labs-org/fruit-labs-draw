// Website screenshots: a hidden window with throwaway data, drawn by a real MCP client.
// Run with `npm run site:shots`. Writes website/assets/shots/<name>-<light|dark>.webp.
const { app, BrowserWindow } = require("electron");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const readline = require("readline");

const tmp = "/tmp/fruit-draw-shots"; // short path: unix sockets have a length limit
const out = path.join(__dirname, "../website/assets/shots");
fs.rmSync(tmp, { recursive: true, force: true });
fs.mkdirSync(tmp, { recursive: true });
fs.mkdirSync(out, { recursive: true });
process.env.FRUIT_DRAW_DATA = path.join(tmp, "data"); // never touch real boards
process.env.FRUIT_DRAW_HIDDEN = "1";
process.env.FRUIT_DRAW_HOME = path.join(tmp, "home"); // agent settings: a throwaway home
process.env.FRUIT_DRAW_EXPORT_DIR = tmp;
fs.mkdirSync(process.env.FRUIT_DRAW_DATA);
// Pretend the common agents are installed, so the one-click list shows them as found.
for (const dir of [".codex", ".cursor", ".gemini", ".config/opencode", "Library/Application Support/Claude"]) {
  fs.mkdirSync(path.join(process.env.FRUIT_DRAW_HOME, dir), { recursive: true });
}
fs.writeFileSync(path.join(process.env.FRUIT_DRAW_HOME, ".claude.json"), "{}");
fs.writeFileSync(path.join(process.env.FRUIT_DRAW_HOME, ".codex/config.toml"), "");
require("../electron/main.cjs");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => { console.log("timed out"); app.exit(1); }, 240000);

// Shown instead of this computer's paths in the setup screens.
const SHOWN_COMMAND = "/Applications/Fruit Draw.app/Contents/MacOS/Fruit Draw";
const SHOWN_SCRIPT = "/Users/you/Library/Application Support/Fruit Draw/mcp.cjs";

const SCENES = {
  architecture: {
    name: "Checkout system",
    ops: `text t 0,-110 "Checkout system" XL
rect web 0,0 220x84 "Web app" blue
rect mob 0,200 220x84 "Mobile app" blue
rect api 360,100 220x84 "API gateway" green
rect auth 720,-40 220x84 "Auth" purple
rect ord 720,120 220x84 "Orders" purple
rect pay 720,280 220x84 "Payments" purple
ellipse db 1060,120 200x96 "Postgres" orange
diamond c 360,300 220x130 "Cached?"
note n 1060,-110 220x170 "Ship Friday?\\nNeeds a load test first"
arrow a1 web>api "HTTPS"
arrow a2 mob>api
arrow a3 api>auth
arrow a4 api>ord
arrow a5 api>pay
arrow a6 ord>db "SQL"
arrow a7 api>c`,
  },
  wireframe: {
    name: "App wireframes",
    ops: `frame s1 0,0 300x600 "1 Login"
text h1 30,60 "Welcome back" L
rect e 30,140 240x46 "Email"
rect p 30,206 240x46 "Password"
rect go 30,282 240x52 "Sign in" blue bg=#a5d8ff fill=solid
text f 76,356 "Forgot password?" blue S
frame s2 420,0 300x600 "2 Home"
rect sr 450,40 240x42 "Search"
rect c1 450,104 240x130 "Card"
rect c2 450,254 240x130 "Card"
rect tab 420,540 300x60 "Home   Saved   Profile"
frame s3 840,0 300x600 "3 Detail"
rect img 870,40 240x190 "Photo"
text t3 870,252 "Product name" M
text d3 870,292 "A short description of\\nwhat this is." S
rect buy 870,520 240x52 "Add to cart" green bg=#b2f2bb fill=solid
arrow f1 go>c1 "signed in"
arrow f2 c2>img "open"
set all font=normal edges=sharp sloppiness=architect`,
  },
  brainstorm: {
    name: "Idea dump",
    ops: `text h 0,-90 "Offline recipe app" XL
text t1 0,0 "Features" L
note a 0,60 200x150 "Works with no internet" green
note b 0,230 200x150 "Shopping list from a recipe" green
note c 0,400 200x150 "Cook mode: big text" green
text t2 300,0 "Risks" L
note d 300,60 200x150 "Photos make the app huge" red
note e 300,230 200x150 "Sync later is hard" red
text t3 600,0 "Questions" L
note f 600,60 200x150 "Free or paid?" orange
note g 600,230 200x150 "Phone first, or both?" orange
note i 600,400 200x150 "Import from websites?" orange`,
  },
  plan: {
    name: "Plan",
    ops: `frame now 0,0 340x520 "Now"
frame next 400,0 340x520 "Next"
frame later 800,0 340x520 "Later"
rect r1 30,50 280x70 "Recipe list" green
rect r2 30,150 280x70 "Recipe page" green
rect r3 30,250 280x70 "Save offline" green
rect r4 430,50 280x70 "Shopping list" blue
rect r5 430,150 280x70 "Cook mode" blue
rect r6 830,50 280x70 "Import from web" purple
rect r7 830,150 280x70 "Sync between devices" purple
arrow d1 r2>r5
arrow d2 r3>r7 "needs"
arrow d3 r1>r4
set all edges=round`,
  },
};

app.whenReady().then(async () => {
  await sleep(500);
  const win = BrowserWindow.getAllWindows()[0];
  win.setContentSize(1440, 900);
  const wc = win.webContents;
  await sleep(3500);
  const js = (code) => wc.executeJavaScript(code, true);
  // Retina-sharp screenshots.
  wc.debugger.attach("1.3");
  await wc.debugger.sendCommand("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
  await sleep(800);
  const info = await js(`window.desktop.agentInfo()`);
  const mask = () => js(`(() => {
    const swap = (t) => t.split(${JSON.stringify(info.command)}).join(${JSON.stringify(SHOWN_COMMAND)}).split(${JSON.stringify(info.script)}).join(${JSON.stringify(SHOWN_SCRIPT)});
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) walk.currentNode.nodeValue = swap(walk.currentNode.nodeValue);
  })()`);
  const shot = async (name) => {
    await sleep(700);
    await mask();
    await sleep(100);
    const { data } = await wc.debugger.sendCommand("Page.captureScreenshot", { format: "webp", quality: 88 });
    fs.writeFileSync(path.join(out, `${name}.webp`), Buffer.from(data, "base64"));
    console.log("saved", name);
  };
  const clickText = (text) => js(`(() => { const b = [...document.querySelectorAll("button")].find((e) => e.innerText.trim() === ${JSON.stringify(text)}); b?.click(); return !!b; })()`);
  const press = (label) => js(`document.querySelector('[aria-label=${JSON.stringify(label)}]')?.click()`);
  const escape = async () => {
    wc.sendInputEvent({ type: "keyDown", keyCode: "Escape" });
    wc.sendInputEvent({ type: "keyUp", keyCode: "Escape" });
    await sleep(400);
  };

  await js(`window.desktop.setAgentAccess(true)`);
  const mcp = spawn(info.command, [info.script], { env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", FRUIT_DRAW_SOCKET: path.join(process.env.FRUIT_DRAW_DATA, "agent.sock") } });
  const waiting = new Map();
  readline.createInterface({ input: mcp.stdout }).on("line", (line) => { const m = JSON.parse(line); waiting.get(m.id)?.(m); });
  let next = 0;
  const rpc = (method, params) => new Promise((res) => { waiting.set(++next, res); mcp.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: next, method, params }) + "\n"); });
  const tool = async (name, args = {}) => {
    const r = (await rpc("tools/call", { name, arguments: args })).result;
    if (r.isError) console.log("  error:", name, r.content[0].text);
    return r;
  };
  await rpc("initialize", {});
  const both = async (name) => {
    await shot(`${name}-light`);
    await tool("board_view", { theme: "dark" });
    await shot(`${name}-dark`);
    await tool("board_view", { theme: "light" });
  };

  for (const [key, scene] of Object.entries(SCENES)) {
    await tool("boards", { action: "new", name: scene.name });
    await tool("board_draw", { ops: scene.ops });
    await js(`document.activeElement?.blur()`);
    await tool("board_view", { fit: true, tool: "selection" });
    await both(key);
  }

  // The agent asks a question on the board.
  await tool("boards", { action: "open", board: "Idea dump" });
  await tool("board_view", { fit: true });
  await tool("board_view", { zoom: 80 });
  const asking = tool("board_ask", { question: "Should version one be free or paid?", options: ["Free", "Paid", "Free with a paid plan"] });
  await sleep(800);
  await both("ask");
  await clickText("Free");
  await asking;

  // The connect panel, both modes.
  await tool("boards", { action: "open", board: "Checkout system" });
  if (!(await clickText("MCP on"))) await clickText("MCP");
  await sleep(1500);
  // Show the switch on, as it is once a person allows agents.
  await js(`(() => {
    const d = document.querySelector("[role=dialog]");
    const sw = d.querySelector('[role="switch"], input[type="checkbox"]');
    const on = sw && (sw.checked || sw.getAttribute("aria-checked") === "true");
    if (!on) (sw || [...d.querySelectorAll("label, span")].find((e) => e.textContent.trim() === "Allow agents to use this board"))?.click();
  })()`);
  await sleep(1200);
  await both("connect");
  await clickText("Manual");
  await sleep(1000);
  await both("connect-manual");
  await escape();

  // Customize and the boards list.
  await press("Customize");
  await sleep(1500);
  await both("customize");
  await escape();
  await press("Your boards");
  await sleep(1500);
  await both("boards");
  await escape();

  // The toolbar on top, for the "make it yours" section.
  await tool("board_view", { toolbar: "top" });
  await both("toolbar-top");
  await tool("board_view", { toolbar: "left" });

  mcp.kill();
  app.exit(0);
});

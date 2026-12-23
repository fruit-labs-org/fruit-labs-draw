// End-to-end check in a hidden window: real input events, then a real MCP client.
const { app, BrowserWindow } = require("electron");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const readline = require("readline");

const out = "/tmp/fruit-draw-smoke"; // short path: unix sockets have a length limit
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
process.env.FRUIT_DRAW_DATA = path.join(out, "data"); // never touch real boards
process.env.FRUIT_DRAW_HIDDEN = "1";
fs.mkdirSync(process.env.FRUIT_DRAW_DATA);
process.env.FRUIT_DRAW_HOME = path.join(out, "home"); // agent settings: a throwaway home
process.env.FRUIT_DRAW_EXPORT_DIR = out; // skips the save dialog
fs.mkdirSync(path.join(process.env.FRUIT_DRAW_HOME, ".cursor"), { recursive: true });
fs.writeFileSync(path.join(process.env.FRUIT_DRAW_HOME, ".cursor/mcp.json"), '{"mcpServers":{"other":{"command":"keep-me"}}}');
require("../electron/main.cjs");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = {};
const errors = [];
const check = (name, ok, detail) => {
  results[name] = ok;
  process.stdout.write(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}\n`);
};
setTimeout(() => { console.log("FAIL timed out"); app.exit(1); }, 380000);

app.whenReady().then(async () => {
  await sleep(500);
  const win = BrowserWindow.getAllWindows()[0];
  win.setContentSize(1400, 900);
  const wc = win.webContents;
  wc.on("console-message", (e) => e.level === "error" && !e.message.includes("esm.sh") && errors.push(e.message));
  await sleep(3500);
  const js = (code) => wc.executeJavaScript(code, true);
  const shot = async (name) => { await sleep(300); fs.writeFileSync(path.join(out, `${name}.png`), (await wc.capturePage()).toPNG()); };
  wc.debugger.attach("1.3");
  const cdp = (method, params) => wc.debugger.sendCommand(method, params);
  await cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
  const key = async (k, mod = 0) => {
    const code = k === "Escape" ? k : k === "\\" ? "Backslash" : `Key${k.toUpperCase()}`;
    const vk = k === "Escape" ? 27 : k === "\\" ? 220 : k.toUpperCase().charCodeAt(0);
    const base = { key: k, code, windowsVirtualKeyCode: vk, modifiers: mod };
    await cdp("Input.dispatchKeyEvent", { ...base, type: "keyDown", text: !mod && k.length === 1 ? k : "" });
    await cdp("Input.dispatchKeyEvent", { ...base, type: "keyUp" });
    await sleep(250);
  };
  const mouse = (type, x, y, buttons) =>
    cdp("Input.dispatchMouseEvent", { type, x, y, buttons, button: type === "mouseMoved" && !buttons ? "none" : "left", clickCount: 1 });
  const drag = async (x1, y1, x2, y2) => {
    await mouse("mouseMoved", x1, y1, 0);
    await mouse("mousePressed", x1, y1, 1);
    for (let i = 1; i <= 8; i++) { await mouse("mouseMoved", x1 + ((x2 - x1) * i) / 8, y1 + ((y2 - y1) * i) / 8, 1); await sleep(30); }
    await mouse("mouseReleased", x2, y2, 0);
    await sleep(300);
  };
  const types = async () => { await sleep(600); return js(`new Promise((res) => { const o = indexedDB.open("offline-draw"); o.onsuccess = () => {
    const kv = o.result.transaction("kv").objectStore("kv"); const b = kv.get("boards");
    b.onsuccess = () => { const g = kv.get("scene:" + b.result.current);
    g.onsuccess = () => res(g.result ? JSON.parse(g.result.scene).elements.filter((e) => !e.isDeleted).map((e) => e.type) : []); }; }; })`); };
  const clickText = (text) => js(`(() => { const b = [...document.querySelectorAll("button")].find((e) => e.innerText.trim() === ${JSON.stringify(text)}); b?.click(); return !!b; })()`);

  await shot("1-empty");
  for (const [i, k] of ["r", "d", "o", "a", "l", "p"].entries()) {
    const x = 220 + (i % 3) * 260, y = 180 + Math.floor(i / 3) * 220;
    await key(k);
    await drag(x, y, x + 150, y + 110);
    await key("Escape");
  }
  let drawn = await types();
  check("draw tools", ["rectangle", "diamond", "ellipse", "arrow", "line", "freedraw"].every((t) => drawn.includes(t)), drawn.join(","));
  await js(`document.querySelector('[data-tool="rectangle"]').click()`);
  await drag(220, 640, 370, 740);
  check("dock button picks a tool", (await types()).length === drawn.length + 1);
  drawn = await types();
  await key("e");
  await drag(400, 235, 340, 235);
  check("eraser", (await types()).length < drawn.length);
  await key("z", 4);
  check("undo", (await types()).length === drawn.length);
  await key("Escape");
  await shot("2-drawn");
  await key("\\", 4);
  check("toolbar hides", await js(`!document.querySelector(".fb-dock") && !!document.querySelector(".fb-restore")`));
  await key("\\", 4);
  check("toolbar returns", await js(`!!document.querySelector(".fb-dock")`));
  check("old menus hidden", await js(`getComputedStyle(document.querySelector(".exc-region-top-center *")).visibility === "hidden"`));
  check("no old name on screen", await js(`!/excalidraw/i.test(document.body.innerText)`));

  // --- MCP ---
  await js(`window.desktop.setAgentAccess(true)`);
  await clickText("MCP");
  await sleep(600);
  if (!(await js(`!!document.querySelector("[role=dialog]")`))) await clickText("MCP on");
  await sleep(500);
  await shot("3-connect");
  check("connect guide", await js(`document.querySelector("[role=dialog]")?.innerText.includes("Setup prompt") && document.querySelector("[role=dialog]").innerText.includes("Claude Code")`));
  await clickText("Manual");
  await sleep(400);
  check("manual guide", await js(`document.querySelector("[role=dialog]").innerText.includes("claude mcp add")`));
  await key("Escape");
  const info = await js(`window.desktop.agentInfo()`);
  const mcp = spawn(info.command, [info.script], { env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", FRUIT_DRAW_SOCKET: path.join(process.env.FRUIT_DRAW_DATA, "agent.sock") } });
  const waiting = new Map();
  readline.createInterface({ input: mcp.stdout }).on("line", (line) => { const m = JSON.parse(line); waiting.get(m.id)?.(m); });
  let next = 0;
  const rpc = (method, params) => new Promise((res) => { waiting.set(++next, res); mcp.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: next, method, params }) + "\n"); });
  const tool = async (name, args = {}) => (await rpc("tools/call", { name, arguments: args })).result;
  const text = (r) => r.content[0].text;

  check("mcp handshake", (await rpc("initialize", {})).result.serverInfo.name === "fruit-draw");
  check("mcp tool list", (await rpc("tools/list", {})).result.tools.length === 7);
  await js(`window.confirm = () => true; 0`);
  const everything = text(await tool("board_read"));
  const ids = everything.split("\n").filter((l) => l.includes(" ")).map((l) => l.split(" ")[0]);
  await tool("board_draw", { ops: ids.map((id) => `del ${id}`).join("\n") });
  check("mcp delete", text(await tool("board_read")) === "(empty board)", text(await tool("board_read")));
  const drew = await tool("board_draw", { ops: 'rect web 0,0 "Web app" blue\nrect api 360,0 "API" green\nellipse db 360,240 "Database" orange\ndiamond q 0,220 180x120 "Cached?"\nnote n 640,0 "Ship Friday?"\narrow a1 web>api "HTTPS"\narrow a2 api>db\ntext t 0,-80 "System sketch"' });
  check("mcp draw", !drew.isError, text(drew));
  const read = text(await tool("board_read"));
  check("compact read", /a1 arrow web>api "HTTPS"/.test(read) && /web rect 0,0 \d+x80 "Web app" blue/.test(read), `\n${read}\n(${read.length} chars)`);
  const bad = await tool("board_draw", { ops: "arrow x web>nothing" });
  check("mcp error message", bad.isError && text(bad).includes("nothing"), text(bad));
  await shot("4-agent-drawing");
  const asking = tool("board_ask", { question: "Which database should we use?", options: ["Postgres", "SQLite"] });
  await sleep(700);
  await shot("5-ask");
  await clickText("SQLite");
  check("ask the user", text(await asking) === "SQLite");
  const look = await tool("board_look");
  check("screenshot tool", look.content[0].type === "image" && look.content[0].data.length > 5000);
  // --- everything a person can do, an agent can do ---
  const say = async (name, args) => { const r = await tool(name, args); if (r.isError) console.log("   ", name, JSON.stringify(args).slice(0, 80), "->", text(r)); return r; };
  const home = text(await say("boards")).split("\n")[0].split(" ")[0];
  await say("boards", { action: "new", name: "Wireframes" });
  await say("board_draw", { ops: 'frame phone 0,0 360x640 "Login screen"\nrect email 40,160 280x50 "Email"\nrect pass 40,240 280x50 "Password"\nrect go 40,340 280x56 "Sign in" blue\ntext h 40,80 "Welcome back" XL\npen u 40,130 120,140 220,128\nrect spare 500,0 "Spare"' });
  let wire = text(await say("board_read"));
  check("agent wireframe", /phone frame 0,0 360x640 "Login screen"/.test(wire) && /go rect 40,340 280x56 "Sign in" blue/.test(wire), `\n${wire}`);
  check("agent pen keeps its points", /u line 40,130 180x12/.test(wire), wire);
  const edit = await say("board_draw", { ops: 'arrow n go>spare "next"\nmove spare 600,100\nsize spare 200x100\nlabel spare "Home screen"\nlabel h "Hello"\ncolor email red\nfill pass #123abc\nstyle email dashed\nwidth email bold\nfront email\nlock pass\nunlock pass\ngroup email pass\nungroup email\ndel u' });
  wire = text(await say("board_read"));
  check("agent editing", !edit.isError && /spare rect 600,100 200x100 "Home screen"/.test(wire) && /h text .*"Hello"/.test(wire) && /email rect .*red/.test(wire) && !/ pen /.test(wire) && /n arrow go>spare "next"/.test(wire), `\n${wire}`);
  check("set all skips shapes a setting does not fit", !(await say("board_draw", { ops: "set all arrow=round" })).isError);
  const rejected = await tool("board_draw", { ops: "rect z 0,900\nbogus x" });
  check("a bad line changes nothing", rejected.isError && !text(await say("board_read")).includes("z rect"));
  check("agent mermaid", !(await say("board_draw", { ops: 'mermaid "flowchart LR\\n  Idea-->Plan-->Build"' })).isError && text(await say("board_read")).includes('"Build"'));
  await shot("10-wireframe");
  const picture = path.join(out, "pic.png");
  fs.copyFileSync(path.join(__dirname, "../build/icon.png"), picture);
  check("agent image", !(await say("board_draw", { ops: `image logo 900,0 "${picture}"` })).isError && text(await say("board_read")).includes("logo image"));
  check("agent cannot read other files", (await tool("board_draw", { ops: 'image x 0,0 "/etc/hosts"' })).isError === true);
  check("agent view", !(await say("board_view", { fit: true, grid: true })).isError);

  await say("boards", { action: "open", board: home });
  const other = text(await say("board_read", { board: "Wireframes" }));
  check("agent reads another board", other.includes('"Sign in"') && !text(await say("board_read")).includes('"Sign in"'));
  const paths = {};
  for (const format of ["png", "svg", "pdf", "mermaid", "fruitdraw"]) {
    paths[format] = text(await say("board_export", { format, board: "Wireframes" })).split("\n")[0];
  }
  check("agent exports", Object.values(paths).every((file) => fs.existsSync(file) && fs.statSync(file).size > 50), JSON.stringify(Object.keys(paths).filter((k) => !fs.existsSync(paths[k]))));
  await say("boards", { action: "import", path: paths.fruitdraw });
  check("agent imports a file", text(await say("board_read")).includes('"Sign in"'));
  await say("boards", { action: "rename", board: text(await say("boards")).split("\n").pop().split(" ")[0], name: "Copy" });
  const renamed = text(await say("boards"));
  check("agent renames", renamed.includes('"Wireframes"') && renamed.includes('"Copy"'), `\n${renamed}`);
  const target = renamed.split("\n").pop().split(" ")[0];
  const replaced = tool("board_ask", { question: "Still there?" });
  await sleep(500);
  const removing = tool("boards", { action: "delete", board: target });
  await sleep(900);
  await clickText("Delete");
  const after = text(await removing);
  check("delete asks the user first", !after.includes(target), after);
  check("a replaced question is answered", text(await replaced).includes("replaced"));
  await say("boards", { action: "open", board: home });
  await sleep(800);

  const styled = await say("board_draw", { ops: 'rect s1 0,800 "Room" edges=sharp fill=hachure bg=blue\nrect s2 300,900 "Hall"\nset s2 edges=sharp sloppiness=architect font=code size=L opacity=60 width=bold stroke=dotted align=left valign=top\nduplicate s2 s3 600,1000\nalign top s1 s2 s3\ndistribute x s1 s2 s3\narrow k s1>s2 arrow=elbow end=triangle' });
  await sleep(700);
  const saved = await js(`new Promise((res) => { const o = indexedDB.open("offline-draw"); o.onsuccess = () => {
    const kv = o.result.transaction("kv").objectStore("kv"); const b = kv.get("boards");
    b.onsuccess = () => { const g = kv.get("scene:" + b.result.current);
    g.onsuccess = () => res(JSON.parse(g.result.scene).elements.filter((e) => !e.isDeleted)); }; }; })`);
  const by = Object.fromEntries(saved.map((e) => [e.id, e]));
  const label = saved.find((e) => e.containerId === "s2");
  check("agent sets every style", by.s1?.roundness === null && by.s1.fillStyle === "hachure" && by.s2?.roughness === 0 && by.s2.opacity === 60 &&
    by.s2.strokeWidth === 4 && by.s2.strokeStyle === "dotted" && label.fontFamily === 8 && label.fontSize === 28 && label.textAlign === "left" &&
    by.k.points.length === 4 && by.k.endArrowhead === "triangle");
  check("agent duplicate and align", !!by.s3 && by.s1.y === by.s2.y && by.s2.y === by.s3.y);
  await say("board_view", { toolbar: "top", theme: "dark", grid: false, snap: true, background: "#fffce8", tool: "rectangle" });
  await sleep(700);
  check("agent changes app settings", await js(`!!document.querySelector(".fb-dock--top") && document.documentElement.dataset.theme === "dark" && document.querySelector('[data-tool="rectangle"]').getAttribute("aria-pressed") === "true"`));
  await shot("11-top-toolbar");
  await say("board_view", { toolbar: "left", theme: "light", background: "#ffffff", tool: "selection" });
  check("no message button", await js(`!document.querySelector('[aria-label="Message your agent"]')`));
  await js(`window.desktop.setAgentAccess(false)`);
  check("access off blocks agents", (await tool("board_read")).isError === true);
  mcp.kill();

  // Every dialog our buttons open, and the style panel.
  const dialogCheck = async (label, trigger, name) => {
    await trigger();
    await sleep(2500);
    const seen = await js(`document.querySelector("[role=dialog]")?.innerText || ""`);
    await shot(name);
    check(`${label} opens`, seen.length > 0);
    check(`${label} has no old name`, !/excalidraw/i.test(seen));
    await key("Escape");
    await key("Escape");
    await sleep(300);
  };
  const click = (label) => () => js(`document.querySelector('[aria-label=${JSON.stringify(label)}]').click()`);
  const fromExport = async () => {
    await click("Export")(); await sleep(500);
    await js(`[...document.querySelectorAll('[role=menuitem]')].find((e) => e.innerText.includes("Image")).click()`);
  };
  await dialogCheck("Image export", fromExport, "d-export");
  await dialogCheck("Diagram from text", click("Diagram from text"), "d-mermaid");
  await dialogCheck("Commands", click("Commands"), "d-commands");
  await dialogCheck("Shortcuts", click("Shortcuts"), "d-help");
  check("shape library removed", await js(`!document.querySelector('[aria-label="Shape library"]')`));
  await key("a", 4);
  await sleep(500);
  await shot("d-styles");
  check("style panel on the right", await js(`(() => { const r = document.querySelector(".exc-region-center-left").getBoundingClientRect(); return r.width > 0 && r.left > innerWidth / 2; })()`));
  await key("Escape");

  // --- colours ---
  await js(`document.querySelector('.fb-dock [data-tool="selection"]').click()`);
  await key("a", 4);
  await click("Stroke colour")();
  await sleep(500);
  await shot("9-colours");
  await js(`document.querySelector('.fb-colors [aria-label="#e03131"]').click()`);
  await sleep(400);
  const strokes = () => js(`new Promise((res) => { const o = indexedDB.open("offline-draw"); o.onsuccess = () => {
    const kv = o.result.transaction("kv").objectStore("kv"); const b = kv.get("boards");
    b.onsuccess = () => { const g = kv.get("scene:" + b.result.current);
    g.onsuccess = () => res([...new Set(JSON.parse(g.result.scene).elements.filter((e) => !e.isDeleted).map((e) => e.strokeColor))]); }; }; })`);
  await sleep(500);
  check("preset colour applies", JSON.stringify(await strokes()) === '["#e03131"]', JSON.stringify(await strokes()));
  await js(`(() => { const i = document.querySelector('.fb-colors [aria-label="Hex colour"]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "#7a4dff"); i.dispatchEvent(new Event("input", { bubbles: true })); return 0; })()`);
  await sleep(900);
  check("any hex colour applies", JSON.stringify(await strokes()) === '["#7a4dff"]', JSON.stringify(await strokes()));
  check("one colour picker only", await js(`[...document.querySelectorAll(".color-picker-container")].every((e) => !e.getClientRects().length)`));
  await click("Stroke colour")();
  await key("Escape");
  check("save as button", await js(`!!document.querySelector('[aria-label="Save as (another copy)"]')`));
  win.setContentSize(1920, 1200);
  await sleep(600);
  check("all tools shown on a big window", await js(`!document.querySelector('[aria-label="More tools"]') && document.querySelectorAll(".fb-dock [data-tool]").length === 17`));
  win.setContentSize(1400, 900);
  await sleep(500);

  // --- zoom ---
  const zoom = () => js(`document.querySelector(".fb-zoom-value").innerText`);
  const press = async (label) => { await js(`document.querySelector('.fb-zoom [aria-label="${label}"]').click()`); await sleep(300); };
  await press("Reset zoom"); await press("Zoom in"); const zoomedIn = await zoom();
  await press("Zoom out"); await press("Zoom out"); const zoomedOut = await zoom();
  await press("Reset zoom");
  check("zoom buttons", zoomedIn === "120%" && zoomedOut === "83%" && (await zoom()) === "100%", `${zoomedIn} ${zoomedOut} ${await zoom()}`);

  // --- exports ---
  const menu = async (item) => {
    await js(`document.querySelector('[aria-label="Export"]').click()`);
    await sleep(500);
    await js(`[...document.querySelectorAll('[role=menuitem]')].find((e) => e.innerText.includes(${JSON.stringify(item)}))?.click()`);
    await sleep(3500);
  };
  const exported = (ext) => fs.readdirSync(out).find((f) => f.endsWith(ext));
  await menu("PDF");
  const pdf = exported(".pdf") && fs.readFileSync(path.join(out, exported(".pdf")));
  check("PDF export", !!pdf && pdf.subarray(0, 5).toString() === "%PDF-" && pdf.length > 5000, `${pdf?.length} bytes`);
  await menu("Mermaid file");
  const mmd = exported(".mmd") ? fs.readFileSync(path.join(out, exported(".mmd")), "utf8") : "";
  check("Mermaid export", mmd.startsWith("flowchart ") && mmd.includes('["Web app"]') && /n\d -->\|"HTTPS"\| n\d/.test(mmd), `\n${mmd}`);

  // --- boards ---
  const count = (await types()).length;
  await key("n", 4);
  await sleep(1500);
  check("new board is empty", (await types()).length === 0);
  await key("r"); await drag(400, 300, 560, 420); await key("Escape");
  check("new board saves itself", (await types()).length === 1);
  await js(`document.querySelector('[aria-label="Your boards"]').click()`);
  await sleep(600);
  await shot("8-boards");
  check("two boards listed", (await js(`document.querySelectorAll(".fb-board").length`)) === 3);
  await js(`document.querySelector('.fb-board[data-current="false"] > button').click()`);
  await sleep(2000);
  check("first board is intact", (await types()).length === count, `${(await types()).length}/${count}`);

  // --- one-click setup ---
  const targets = await js(`window.desktop.agentTargets()`);
  const done = await js(`window.desktop.connectAgent("cursor")`);
  const cursor = JSON.parse(fs.readFileSync(path.join(process.env.FRUIT_DRAW_HOME, ".cursor/mcp.json"), "utf8"));
  check("one-click connect", done.ok && cursor.mcpServers["fruit-draw"].args[0].endsWith("mcp.cjs") && cursor.mcpServers.other.command === "keep-me" &&
    fs.existsSync(path.join(process.env.FRUIT_DRAW_HOME, ".cursor/mcp.json.fruitdraw-backup")) && targets.find((t) => t.id === "cursor").found);

  // --- nothing may overlap, at any size or toolbar position ---
  const overlaps = () => js(`(() => {
    const boxes = [".fb-title", ".fb-actions", ".fb-dock", ".fb-zoom", ".exc-region-center-left .exc-region-item"]
      .map((s) => [s, document.querySelector(s)?.getBoundingClientRect()]).filter(([, r]) => r && r.width);
    const bad = [];
    boxes.forEach(([a, r], i) => {
      if (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) bad.push(a + " off screen");
      boxes.slice(i + 1).forEach(([b, q]) => { if (r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom) bad.push(a + " x " + b); });
    });
    return bad;
  })()`);
  const problems = [];
  for (const side of ["left", "right", "top", "bottom"]) {
    await js(`localStorage.setItem("fb-dock", '"${side}"')`);
    wc.reload();
    await sleep(3000);
    for (const [w, h] of [[900, 600], [1400, 867], [1920, 1080]]) {
      win.setContentSize(w, h);
      await sleep(500);
      await js(`document.querySelector('.fb-dock [data-tool="selection"]').click()`);
      await key("a", 4);
      await sleep(300);
      problems.push(...(await overlaps()).map((p) => `${side} ${w}x${h}: ${p}`));
      if (w === 900 || side === "right") await shot(`size-${side}-${w}`);
      await key("Escape");
    }
  }
  check("no overlapping bars", problems.length === 0, problems.join("; "));
  win.setContentSize(1400, 900);

  await js(`localStorage.setItem("fb-theme", '"dark"'); localStorage.setItem("fb-dock", '"bottom"')`);
  const before = (await types()).length;
  wc.reload();
  await sleep(3500);
  check("board survives restart", (await types()).length === before, `${before} items`);
  await shot("6-dark");
  await js(`document.querySelector('[aria-label="Customize"]').click()`);
  await sleep(600);
  await shot("7-customize");
  check("network blocked", (await js(`fetch("https://example.com").then(() => "open", () => "blocked")`)) === "blocked");
  const unexpected = errors.filter((e) => !e.includes("example.com"));
  check("no console errors", unexpected.length === 0, unexpected.slice(0, 3).join(" | ").slice(0, 600));

  const failed = Object.values(results).filter((ok) => !ok).length;
  console.log(`${Object.keys(results).length - failed}/${Object.keys(results).length} passed`);
  app.exit(failed ? 1 : 0);
});

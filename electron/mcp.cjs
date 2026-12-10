// MCP server (stdio). Forwards tool calls to the running Fruit Draw app.
const net = require("net");
const os = require("os");
const path = require("path");
const readline = require("readline");

const dataDir = {
  darwin: path.join(os.homedir(), "Library/Application Support"),
  win32: process.env.APPDATA || "",
}[process.platform] || process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
const SOCKET =
  process.env.FRUIT_DRAW_SOCKET ||
  (process.platform === "win32"
    ? "\\\\.\\pipe\\fruit-draw-" + os.userInfo().username
    : path.join(dataDir, "Fruit Draw", "agent.sock"));

const object = (properties = {}, required) => ({ type: "object", properties, ...(required && { required }) });
const str = { type: "string" };
const board = { type: "string", description: "Board name or id; default: the open one" };

const TOOLS = [
  {
    name: "boards",
    description: "The user's boards. action: list (default) | new (name) | open (board) | rename (board,name) | delete (board; the user is asked) | import (path to a .fruitdraw file).",
    inputSchema: object({ action: str, board: str, name: str, path: str }),
  },
  {
    name: "board_read",
    description: 'Read a board (without opening it). One item per line: `id kind x,y WxH "text" color` (links: `id arrow from>to`). `*` = selected by the user.',
    inputSchema: object({ board }),
  },
  {
    name: "board_draw",
    description:
      'Edit a board, one command per line, run in order:\n' +
      'rect|ellipse|diamond|note ID x,y [WxH] ["text"] [color]\n' +
      'frame ID x,y WxH ["name"]   (screen or section; holds what is inside)\n' +
      'text ID x,y "text" [color] [S|M|L|XL]\n' +
      'arrow|line ID from>to ["text"] [color]\n' +
      'pen ID x,y x,y … [color]\n' +
      'image ID x,y [WxH] "/absolute/path.png"\n' +
      'mermaid "flowchart LR\\n A-->B"\n' +
      'move ID x,y | size ID WxH | label ID "text" | color ID color | fill ID color|none\n' +
      'style ID solid|dashed|dotted | width ID thin|medium|bold | front|back|lock|unlock|ungroup|del ID\n' +
      'group ID ID… | duplicate ID NEWID x,y | forward|backward ID | flip h|v ID | clear | undo | redo\n' +
      'align left|center|right|top|middle|bottom ID ID… | distribute x|y ID ID ID…\n' +
      'set ID,ID|all key=value … (also allowed at the end of a creating line): edges=sharp|round fill=hachure|cross|solid|zigzag ' +
      'bg=color|none color= stroke=solid|dashed|dotted width=thin|medium|bold sloppiness=architect|artist|cartoonist opacity=0-100 ' +
      'font=hand|normal|code size=S|M|L|XL align=left|center|right valign=top|middle|bottom arrow=sharp|round|elbow start=|end=none|arrow|bar|circle|triangle|diamond link="url"\n' +
      'Colors: black red green blue orange purple or #rrggbb. y grows downward; leave 80+ between shapes. Use \\n in text for new lines.',
    inputSchema: object({ ops: str, board }, ["ops"]),
  },
  {
    name: "board_export",
    description: "Save a board as pdf, png, svg, mermaid or fruitdraw into Documents/Fruit Draw. Returns the path (mermaid also returns the text).",
    inputSchema: object({ format: str, board }, ["format"]),
  },
  {
    name: "board_view",
    description: "App settings and view: fit, zoom (percent), theme light|dark|system, grid, snap, focus (hide the bars), background #rrggbb, toolbar left|right|top|bottom|hidden, language (e.g. en, fr-FR), tool (selection, rectangle, freedraw, eraser, laser…).",
    inputSchema: object({ fit: { type: "boolean" }, zoom: { type: "number" }, theme: str, grid: { type: "boolean" }, snap: { type: "boolean" },
      focus: { type: "boolean" }, background: str, toolbar: str, language: str, tool: str }),
  },
  {
    name: "board_ask",
    description: "Show the user a question on the board and wait for the answer.",
    inputSchema: object({ question: str, options: { type: "array", items: str } }, ["question"]),
  },
  {
    name: "board_look",
    description: "Screenshot of the open board. Costs far more tokens than board_read; use only to check layout.",
    inputSchema: object(),
  },
];

const call = (method, params) =>
  new Promise((resolve) => {
    let data = "";
    const socket = net.createConnection(SOCKET, () => socket.write(JSON.stringify({ method, params }) + "\n"));
    socket.setEncoding("utf8");
    socket.on("data", (chunk) => (data += chunk));
    socket.on("end", () => {
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve({ error: "The app closed the connection." });
      }
    });
    socket.on("error", () =>
      resolve({ error: "Cannot reach Fruit Draw. Open the app, click MCP and turn on 'Allow agents'." }));
  });

const send = (message) => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n");

readline.createInterface({ input: process.stdin }).on("line", async (line) => {
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    return;
  }
  const { id, method, params } = message;
  if (id === undefined) return;
  if (method === "initialize") {
    send({ id, result: {
      protocolVersion: params?.protocolVersion || "2025-06-18",
      capabilities: { tools: {} },
      serverInfo: { name: "fruit-draw", version: "1.0.0" },
    } });
  } else if (method === "ping") {
    send({ id, result: {} });
  } else if (method === "tools/list") {
    send({ id, result: { tools: TOOLS } });
  } else if (method === "tools/call") {
    const tool = TOOLS.find((item) => item.name === params?.name);
    if (!tool) return send({ id, error: { code: -32602, message: "unknown tool" } });
    const result = await call(tool.name.replace("board_", ""), params.arguments || {});
    const content = result.image
      ? [{ type: "image", data: result.image, mimeType: "image/jpeg" }]
      : [{ type: "text", text: result.error || result.text || "" }];
    send({ id, result: { content, isError: !!result.error } });
  } else {
    send({ id, error: { code: -32601, message: "method not found" } });
  }
});

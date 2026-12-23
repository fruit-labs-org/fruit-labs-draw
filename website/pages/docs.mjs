import { AGENTS, callout, code, icon, kbd, linkCards, prompt, REPO, shot, tabs } from "../lib.mjs";

export const GROUPS = ["Start here", "Use the app", "Agents and MCP", "Guides", "Help"];
const COLOR = { "Start here": "tangerine", "Use the app": "blueberry", "Agents and MCP": "grape", Guides: "kiwi", Help: "ink" };

const doc = (path, group, nav, lead, description, body) => ({
  path, group, nav, lead, description, body, kind: "doc", color: COLOR[group], title: `${nav} | Fruit Draw docs`,
});

// Example paths for a Mac. The app shows the right ones for each computer.
const CMD = "/Applications/Fruit Draw.app/Contents/MacOS/Fruit Draw";
const SCRIPT = "/Users/you/Library/Application Support/Fruit Draw/mcp.cjs";
const server = { command: CMD, args: [SCRIPT], env: { ELECTRON_RUN_AS_NODE: "1" } };
const json = (v) => JSON.stringify(v, null, 2);
const SELF_SETUP = `Connect yourself to my Fruit Draw app. Add a local (stdio) MCP server named "fruit-draw" to your own MCP configuration, keeping every existing server:
command: "${CMD}"
args: ["${SCRIPT}"]
env: {"ELECTRON_RUN_AS_NODE": "1"}
Then tell me to restart you.`;

const TOOL_KEYS = [
  ["Select", "V"], ["Pan", "H"], ["Pen", "P"], ["Text", "T"], ["Sticky note", "N"], ["Box", "R"], ["Circle", "O"], ["Diamond", "D"],
  ["Arrow", "A"], ["Line", "L"], ["Eraser", "E"], ["Image", "9"], ["Frame", "F"], ["Fill", "B"], ["Sketch to shape", "⇧ X"], ["Lasso", ""], ["Laser pointer", "K"],
];
const table = (head, rows) => `<div class="tablewrap"><table class="doc"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const steps = (items) => `<ol class="steps-list">${items.map((i) => `<li>${i}</li>`).join("")}</ol>`;

const agentSetup = [
  ["Claude Code", "Run this in a terminal, then restart Claude Code.", "Terminal", `claude mcp add -s user fruit-draw -e ELECTRON_RUN_AS_NODE=1 -- '${CMD}' '${SCRIPT}'`],
  ["Codex", "Run this in a terminal. To give you more time to answer questions on the board, set <code>tool_timeout_sec = 300</code> for this server in <code>~/.codex/config.toml</code>.", "Terminal", `codex mcp add fruit-draw --env ELECTRON_RUN_AS_NODE=1 -- '${CMD}' '${SCRIPT}'`],
  ["Cursor", "Add this to <code>~/.cursor/mcp.json</code>, keeping any servers already there.", "~/.cursor/mcp.json", json({ mcpServers: { "fruit-draw": server } })],
  ["Gemini CLI", "Run this in a terminal.", "Terminal", `gemini mcp add -s user -e ELECTRON_RUN_AS_NODE=1 fruit-draw '${CMD}' '${SCRIPT}'`],
  ["OpenCode", "Add this to <code>~/.config/opencode/opencode.json</code>.", "opencode.json", json({ mcp: { "fruit-draw": { type: "local", command: [CMD, SCRIPT], environment: server.env, enabled: true } } })],
  ["VS Code", "Add this to <code>.vscode/mcp.json</code> in your project.", ".vscode/mcp.json", json({ servers: { "fruit-draw": { type: "stdio", ...server } } })],
  ["Claude Desktop", "Open Settings → Developer → Edit Config, add this, then restart Claude Desktop.", "claude_desktop_config.json", json({ mcpServers: { "fruit-draw": server } })],
  ["Any MCP agent", "Add a local (stdio) MCP server with these values, in whatever way your agent sets up MCP servers. Or paste the setup prompt below and let the agent do it.", "Server", json(server)],
];

export const docPages = [
  doc("docs/", "Start here", "Getting started", "Install Fruit Draw, draw your first board, then let your agent join in.", "Get started with Fruit Draw, the offline whiteboard any AI agent can draw on.", (root) => `
<p>Fruit Draw is a whiteboard that runs on your computer. You can use it on its own, like a sketchbook for ideas and diagrams. You can also connect <b>any AI agent that supports MCP</b> (Claude Code, Codex, Cursor and many more), so it can read your boards, draw on them and ask you questions.</p>
${shot(root, "architecture", "The Fruit Draw window with a diagram on the board")}
<h2>Three steps</h2>
${steps([
  `<b>Install.</b> Download Fruit Draw for macOS, Windows or Linux and open it. No account is needed. <a href="${root}docs/install/">Install help</a>`,
  `<b>Draw.</b> Pick a tool from the toolbar on the left, or press its key: ${kbd("R")} for a box, ${kbd("A")} for an arrow, ${kbd("N")} for a sticky note. Your board saves itself as you go.`,
  `<b>Connect your agent (optional).</b> Click <b>MCP</b> at the top right, turn on <b>Allow agents</b>, and press <b>Connect</b> next to your agent. <a href="${root}docs/connect/">Connect an agent</a>`,
])}
<h2>The window at a glance</h2>
${table(["Where", "What it does"], [
  ["Top left", "The board name. Click it to rename the board."],
  ["Top right", "New board, your boards, open, save, save as, export, diagram from text, commands, shortcuts, Customize and <b>MCP</b>."],
  ["Left side", "The toolbar, plus the stroke and background colours. Move it to any side in Customize."],
  ["Bottom right", "Undo, redo and zoom. Click the percentage to go back to 100%."],
])}
<h2>Try it with your agent</h2>
<p>Once your agent is connected, keep Fruit Draw open and paste this into it:</p>
${prompt("Read my Fruit Draw board, then sketch the architecture of this project on it.")}
<h2>Where to next</h2>
${linkCards(root, [
  ["docs/drawing/", "Drawing", "Every tool, colour and style.", "PenLine", "tangerine"],
  ["docs/connect/", "Connect an agent", "Set up any MCP agent in a minute.", "Plug", "grape"],
  ["docs/prompts/", "Prompt ideas", "Things to ask your agent.", "MessageSquareText", "blueberry"],
  ["docs/shortcuts/", "Keyboard shortcuts", "Work faster with your keyboard.", "Keyboard", "kiwi"],
])}`),

  doc("docs/install/", "Start here", "Install", "Pick the download for your computer, then open it like any other app.", "Install Fruit Draw on macOS, Windows or Linux.", (root) => `
<p>Every download is on the <a href="${root}download/">download page</a>. Each system has an x64 and an ARM64 version.</p>
${callout("info", "Not sure which one?", "Mac: Apple menu → About This Mac. “Apple M…” means Apple Silicon; “Intel” means Intel. Windows: Settings → System → About → System type. Linux: run <code>uname -m</code>; <code>x86_64</code> is x64 and <code>aarch64</code> is ARM64.")}
${callout("info", "The installers are not signed", "Your computer warns you the first time you open Fruit Draw. The steps below get you past it. Only download Fruit Draw from this site or its GitHub releases.")}
<h2>macOS</h2>
${steps(["Open the <code>.dmg</code> file you downloaded.", "Drag <b>Fruit Draw</b> into <b>Applications</b>.", "Open Fruit Draw from Applications. macOS blocks it the first time; close that message.", "Go to <b>System Settings → Privacy &amp; Security</b>, scroll down and click <b>Open Anyway</b>."])}
<p>If macOS says the app is damaged, run this, then open it again:</p>
${code('xattr -cr "/Applications/Fruit Draw.app"', "Terminal")}
<h2>Windows</h2>
${steps(["Run the <code>.exe</code> file you downloaded.", "If Windows SmartScreen appears, click <b>More info</b>, then <b>Run anyway</b>.", "Follow the installer.", "Open Fruit Draw from the Start menu."])}
<h2>Linux</h2>
<p><b>AppImage</b> runs on most distributions without installing:</p>
${code("chmod +x Fruit-Draw-linux-x86_64.AppImage\n./Fruit-Draw-linux-x86_64.AppImage", "Terminal")}
<p>If it does not start, you may need <code>libfuse2</code> (on Debian and Ubuntu, <code>sudo apt install libfuse2</code>; Ubuntu 24.04 and newer call it <code>libfuse2t64</code>). On ARM64, use the <code>arm64</code> file name.</p>
<p><b>.deb</b> for Debian, Ubuntu and their relatives:</p>
${code("sudo apt install ./Fruit-Draw-linux-amd64.deb", "Terminal")}
${callout("warn", "Moved the app later?", `If you move Fruit Draw after connecting an agent, open <b>MCP</b> and press <b>Reconnect</b> so your agent can find it again. An AppImage counts too.`)}
<h2>Updating</h2>
<p>Download the new version and install it over the old one. Your boards stay where they are.</p>`),

  doc("docs/build/", "Start here", "Build from source", "Fruit Draw is open source, so you can run it or package it yourself.", "Build Fruit Draw from source on macOS, Windows or Linux.", () => `
<p>The code is on <a href="${REPO}">GitHub</a> under the MIT licence, copyright Fruit Labs. The Fruit Draw name and logo are protected trademarks. You need <b>git</b> and <b>Node.js</b> 22.12 or newer.</p>
<h2>Run it</h2>
${code(`git clone ${REPO}.git\ncd fruit-labs-draw\nnpm install\nnpm start`, "Terminal")}
<h2>Check it</h2>
<p>This builds the app, then runs end-to-end checks and a real MCP client test in a hidden window.</p>
${code("npm run smoke", "Terminal")}
<h2>Make installers</h2>
<p>Run the line for the system you are on. The files are written to the <code>release</code> folder.</p>
${code("npm run build && npx electron-builder --mac", "macOS")}
${code("npm run build && npx electron-builder --win", "Windows")}
${code("npm run build && npx electron-builder --linux", "Linux")}`),

  doc("docs/shortcuts/", "Start here", "Keyboard shortcuts", "Every tool has a key. Press <kbd>?</kbd> in the app to see the full list.", "Keyboard shortcuts for Fruit Draw.", () => `
<p>On Windows and Linux, use <kbd>Ctrl</kbd> wherever you see <kbd>⌘</kbd>.</p>
<h2>Tools</h2>
${table(["Tool", "Key", "Tool", "Key"], Array.from({ length: Math.ceil(TOOL_KEYS.length / 2) }, (_, i) => {
  const [a, b] = [TOOL_KEYS[i * 2], TOOL_KEYS[i * 2 + 1]];
  return [a[0], a[1] ? kbd(a[1]) : "—", b ? b[0] : "", b ? (b[1] ? kbd(b[1]) : "From the toolbar") : ""];
}))}
<h2>Boards and files</h2>
${table(["Action", "Shortcut"], [
  ["New board", kbd("⌘", "N")], ["Open a file", kbd("⌘", "O")], ["Save to file", kbd("⌘", "S")], ["Save as another copy", kbd("⌘", "⇧", "S")],
])}
<h2>Editing</h2>
${table(["Action", "Shortcut"], [
  ["Undo", kbd("⌘", "Z")], ["Redo", kbd("⌘", "⇧", "Z")], ["Select all", kbd("⌘", "A")], ["Copy and paste", `${kbd("⌘", "C")} ${kbd("⌘", "V")}`],
  ["Duplicate", kbd("⌘", "D")], ["Group and ungroup", `${kbd("⌘", "G")} ${kbd("⌘", "⇧", "G")}`], ["Delete", kbd("Delete")], ["Back to the select tool", kbd("Esc")],
])}
<h2>View</h2>
${table(["Action", "Shortcut"], [
  ["Hide or show the toolbar", kbd("⌘", "\\")], ["Zoom in and out", `${kbd("⌘", "+")} ${kbd("⌘", "−")}`], ["Fit everything on screen", kbd("⇧", "1")],
  ["Commands", kbd("⌘", "/")], ["All shortcuts", kbd("?")],
])}
${callout("info", "Hold Shift while you draw", "Boxes become squares, circles become round and lines snap to straight angles.")}`),

  doc("docs/drawing/", "Use the app", "Drawing", "17 tools, two colours, and styles from hand-drawn to clean.", "Drawing tools, colours and styles in Fruit Draw.", (root) => `
<h2>Tools</h2>
${table(["Tool", "Key", "Use it for"], [
  ["Select", kbd("V"), "Pick, move, resize and rotate. Drag on empty space to select several things."],
  ["Pan", kbd("H"), "Move around the board. Holding <kbd>Space</kbd> works too."],
  ["Pen", kbd("P"), "Draw freehand."],
  ["Text", kbd("T"), "Write anywhere. Double-click a shape to write inside it."],
  ["Sticky note", kbd("N"), "A coloured note for ideas and to-dos."],
  ["Box, Circle, Diamond", `${kbd("R")} ${kbd("O")} ${kbd("D")}`, "Shapes for diagrams. Diamonds are good for decisions."],
  ["Arrow, Line", `${kbd("A")} ${kbd("L")}`, "Start and end on a shape and the arrow stays attached when you move it."],
  ["Eraser", kbd("E"), "Drag over anything to remove it."],
  ["Image", kbd("9"), "Place a picture from your computer."],
  ["Frame", kbd("F"), "A named area, like a screen in a wireframe. Moving the frame moves what's inside."],
  ["Fill", kbd("B"), "Click a shape to fill it with the background colour."],
  ["Sketch to shape", kbd("⇧", "X"), "Draw a rough shape and it becomes a clean one."],
  ["Lasso", "—", "Draw a loop around things to select them."],
  ["Laser pointer", kbd("K"), "Point at things while you present. The trail fades away."],
])}
${callout("info", "Too many tools?", `Hide the ones you don't use in <a href="${root}docs/customize/">Customize</a>. Tools that don't fit the window move under <b>More tools</b>.`)}
<h2>Colours</h2>
<p>The two circles under the tools set the <b>stroke</b> (outline and text) and the <b>background</b> (fill). Pick a preset, any colour, or type a hex code such as <code>#FF5A36</code>.</p>
<h2>Styles</h2>
<p>Select something to see its style options: fill pattern (hachure, cross-hatch, solid, zigzag), stroke width, solid, dashed or dotted lines, sloppiness (from architect-neat to cartoonist), sharp or round edges, font, text size and opacity. Arrows can be straight, curved or elbowed, with different arrowheads.</p>
<h2>Arrange</h2>
<p>Select several things to align or distribute them, group them, bring them to the front or send them back, lock them so they don't move, or flip them.</p>`),

  doc("docs/boards/", "Use the app", "Boards and files", "Keep as many boards as you like. Every one saves itself.", "Manage boards, files and autosave in Fruit Draw.", (root) => `
${shot(root, "boards", "The Your boards panel with five boards")}
<h2>Boards</h2>
<ul>
<li><b>New board:</b> ${kbd("⌘", "N")}, or the first icon at the top right.</li>
<li><b>Your boards:</b> the grid icon lists every board, newest first. Click one to open it, or the bin to delete it.</li>
<li><b>Rename:</b> click the name at the top left and type.</li>
<li><b>Autosave:</b> every change is saved inside the app straight away. There's no Save button to forget.</li>
</ul>
<h2>Files</h2>
<p>A <code>.fruitdraw</code> file is a copy of a board you can keep, move or send to someone.</p>
${table(["Action", "How", "What happens"], [
  ["Save to file", kbd("⌘", "S"), "Writes the board to a <code>.fruitdraw</code> file. Saving again updates the same file."],
  ["Save as", kbd("⌘", "⇧", "S"), "Writes another copy, under a new name."],
  ["Open", kbd("⌘", "O"), "Opens a <code>.fruitdraw</code> file as a new board. Older <code>.fdraw</code> and <code>.fboard</code> files open too."],
])}
<p>To export a picture, PDF or Mermaid, see <a href="${root}docs/export/">Export</a>.</p>`),

  doc("docs/export/", "Use the app", "Export and Mermaid", "Pictures for slides, PDFs for sharing, Mermaid for your README.", "Export PNG, SVG, PDF and Mermaid, and draw diagrams from Mermaid text.", (root) => `
<h2>Export</h2>
<p>Click the download icon at the top right.</p>
${table(["Format", "Good for"], [
  ["Image (PNG or SVG)", "Slides, docs and chat. Choose the background, dark mode and scale before saving."],
  ["PDF", "Sharing and printing."],
  ["Mermaid file", "A <code>.mmd</code> text file with the diagram, for docs and READMEs."],
  ["Copy as Mermaid", "The same text, copied to the clipboard."],
])}
${callout("info", "What goes into Mermaid", "Shapes, their labels and the arrows between them. Freehand strokes and lines that aren't attached to shapes are left out.")}
<h2>Diagram from text</h2>
<p>Click the diagram icon at the top right and paste Mermaid. You get an editable drawing, not a picture, so you can move and restyle every part.</p>
${code("flowchart LR\n  Idea --> Plan --> Build\n  Plan --> Test", "Mermaid")}
<h2>Ask your agent instead</h2>
${prompt("Export my Architecture board as Mermaid and add it to this project's README.")}
<p>Agents save exports to <b>Documents/Fruit Draw</b>. <a href="${root}docs/agents/#board-export">More about board_export</a></p>`),

  doc("docs/customize/", "Use the app", "Customize", "Put the toolbar where you like and keep only the tools you use.", "Customize the Fruit Draw toolbar, theme, background, grid and language.", (root) => `
<p>Click the sliders icon at the top right to open <b>Customize</b>.</p>
${shot(root, "customize", "The Customize panel")}
${table(["Setting", "Options"], [
  ["Toolbar position", "Left, bottom, top or right. Hide it any time with " + kbd("⌘", "\\") + "."],
  ["Appearance", "Light, dark, or follow your system."],
  ["Background", "Six board colours, from white to black."],
  ["Grid", "Show a grid on the board."],
  ["Snap to objects", "Line things up with each other as you drag."],
  ["Focus mode", "Hide the bars and keep only the board."],
  ["Language of dialogs", "Menus and dialogs in dozens of languages."],
  ["Tools", "Turn each tool on or off, and move it up or down the toolbar."],
])}
${shot(root, "toolbar-top", "Fruit Draw with the toolbar along the top")}
${callout("info", "Your agent can change these too", `Ask “switch Fruit Draw to dark mode with the toolbar at the top”. See <a href="${root}docs/agents/#board-view">board_view</a>.`)}`),

  doc("docs/connect/", "Agents and MCP", "Connect an agent", "Any AI agent that supports MCP can connect. It takes about a minute.", "Connect Claude Code, Codex, Cursor, Gemini CLI, OpenCode, VS Code, Claude Desktop or any MCP agent to Fruit Draw.", (root) => `
<p>Fruit Draw includes an <b>MCP server</b>. MCP (the Model Context Protocol) is the standard way AI agents use tools, so <b>any agent that supports MCP can connect</b>. Ready-made setups exist for these:</p>
<ul class="chips left">${AGENTS.map((a) => `<li>${icon("Check", 14)}${a}</li>`).join("")}<li class="any">${icon("Plus", 14)}Any MCP agent</li></ul>
<h2>1. Allow agents</h2>
<p>Open Fruit Draw, click <b>MCP</b> at the top right and turn on <b>Allow agents to use this board</b>. Agents can't connect while it's off.</p>
${shot(root, "connect", "The Connect your coding agents panel with one-click buttons")}
<h2>2. Connect, the easy way</h2>
<p><b>One click:</b> on the <b>Automatic</b> tab, press <b>Connect</b> next to your agent. Fruit Draw adds itself to that agent's settings and keeps everything already there. This works for Claude Code, Codex, Cursor, Gemini CLI, OpenCode and Claude Desktop.</p>
<p><b>Any other agent:</b> copy the <b>setup prompt</b> from the same tab and paste it into your agent. It adds Fruit Draw to its own MCP settings. It looks like this, with the right paths for your computer:</p>
${code(SELF_SETUP, "Setup prompt")}
<h2>3. Restart your agent and try it</h2>
<p>Restart the agent so it loads the new server. Keep Fruit Draw open, then ask:</p>
${prompt("Read my Fruit Draw board, then sketch the architecture of this project on it.")}
<h2>Manual setup</h2>
<p>Prefer to do it yourself? Open the <b>Manual</b> tab in the app and pick your agent: it shows the exact command or settings for your computer. Here's what each one looks like.</p>
${callout("warn", "Use the paths from the app", "The paths below are examples for a Mac. The app fills in the real paths for your computer, on macOS, Windows and Linux.")}
${tabs(agentSetup.map(([name, where, title, text]) => ({ label: name, body: `<p>${where}</p>${code(text, title)}` })), "Agent")}
${shot(root, "connect-manual", "The Manual tab with a command for Claude Code")}
<h2>How it connects</h2>
<p>Your agent starts a small script (<code>mcp.cjs</code>) that Fruit Draw keeps in its data folder. The script talks to the open app through a private local socket on your computer (a named pipe on Windows). There's no network port and no cloud. <a href="${root}docs/privacy/">Privacy</a></p>
<h2>If it doesn't connect</h2>
<p>See <a href="${root}docs/troubleshooting/">Troubleshooting</a>.</p>`),

  doc("docs/agents/", "Agents and MCP", "What agents can do", "Seven tools. Anything you can do in the app, your agent can do too.", "The Fruit Draw MCP tools: boards, board_read, board_draw, board_export, board_view, board_ask and board_look.", (root) => `
<p>Every tool works on the open board unless you name another one with <code>board</code> (its name or id). You rarely call these yourself: just ask your agent in plain words.</p>
${table(["Tool", "What it does"], [
  [`<a href="#boards"><code>boards</code></a>`, "List, create, open, rename, delete or import boards"],
  [`<a href="#board-read"><code>board_read</code></a>`, "Read a board as one short line per item"],
  [`<a href="#board-draw"><code>board_draw</code></a>`, "Draw, edit, style and arrange"],
  [`<a href="#board-export"><code>board_export</code></a>`, "Save as PDF, PNG, SVG, Mermaid or .fruitdraw"],
  [`<a href="#board-view"><code>board_view</code></a>`, "Change the view and app settings"],
  [`<a href="#board-ask"><code>board_ask</code></a>`, "Ask you a question on the board and wait"],
  [`<a href="#board-look"><code>board_look</code></a>`, "Take a screenshot of the board"],
])}
<h2 id="boards">boards</h2>
<p>Manages your boards. <code>action</code> is one of <code>list</code> (the default), <code>new</code> (with a <code>name</code>), <code>open</code>, <code>rename</code>, <code>delete</code> or <code>import</code> (a path to a <code>.fruitdraw</code> file).</p>
${callout("good", "You stay in control", "When an agent wants to delete a board, Fruit Draw asks you first. Nothing is deleted unless you agree.")}
<h2 id="board-read">board_read</h2>
<p>Reads a board without opening it. Each item is one line: <code>id kind x,y WxH "text" colour</code>. Arrows show what they connect: <code>id arrow from>to</code>. A <code>*</code> marks things you've selected, so you can point and say “change these”.</p>
${code(`web rect 0,0 220x84 "Web app" blue
api rect 360,100 220x84 "API gateway" green *
a1 arrow web>api "HTTPS"
db ellipse 1060,120 200x96 "Postgres" orange
n note 1060,-110 220x170 "Ship Friday?" `, "board_read")}
<p>This is why connecting costs so little: a whole board is usually a few hundred characters.</p>
<h2 id="board-draw">board_draw</h2>
<p>Draws and edits, one command per line, run in order. If one line is wrong, nothing changes and the agent gets a clear error. The full list is in the <a href="${root}docs/board-language/">board language</a>.</p>
${code(`rect web 0,0 "Web app" blue
rect api 360,0 "API" green edges=sharp
arrow a1 web>api "HTTPS"
align top web api`, "board_draw")}
<h2 id="board-export">board_export</h2>
<p>Saves a board as <code>pdf</code>, <code>png</code>, <code>svg</code>, <code>mermaid</code> or <code>fruitdraw</code> into <b>Documents/Fruit Draw</b> and returns the path. For Mermaid it returns the text too, so your agent can put it straight into a file.</p>
<h2 id="board-view">board_view</h2>
<p>Changes the view and settings: <code>fit</code>, <code>zoom</code> (percent), <code>theme</code> (light, dark, system), <code>grid</code>, <code>snap</code>, <code>focus</code>, <code>background</code> (a hex colour), <code>toolbar</code> (left, right, top, bottom, hidden), <code>language</code> (such as <code>fr-FR</code>) and <code>tool</code>.</p>
<h2 id="board-ask">board_ask</h2>
<p>Shows a question on your board and waits for your answer. The agent can offer buttons, and you can always type your own reply or skip.</p>
${shot(root, "ask", "A question from an agent on the board, with three answer buttons")}
${callout("info", "Codex users", "Questions wait for you, so give Codex time: set <code>tool_timeout_sec = 300</code> for the fruit-draw server in <code>~/.codex/config.toml</code>.")}
<h2 id="board-look">board_look</h2>
<p>Takes a screenshot of the open board. Pictures cost far more than text, so agents use it only to check the layout.</p>`),

  doc("docs/board-language/", "Agents and MCP", "Board language", "The short text format agents use to draw. Handy if you want to read along or write it yourself.", "Reference for the Fruit Draw board language used by board_draw.", () => `
<p>One command per line. <code>ID</code> is a short name you choose, like <code>web</code> or <code>a1</code>, used to refer to the item later. <code>x,y</code> is a position: <code>y</code> grows downwards. Leave 80 or more between shapes.</p>
<h2>Create</h2>
${table(["Command", "Makes"], [
  ["<code>rect|ellipse|diamond|note ID x,y [WxH] [\"text\"] [colour]</code>", "A box, circle, diamond or sticky note"],
  ["<code>frame ID x,y WxH [\"name\"]</code>", "A frame (a screen or section) that holds what's inside it"],
  ["<code>text ID x,y \"text\" [colour] [S|M|L|XL]</code>", "Text"],
  ["<code>arrow|line ID from>to [\"text\"] [colour]</code>", "An arrow or line that stays attached to two items"],
  ["<code>pen ID x,y x,y … [colour]</code>", "A freehand stroke through the points"],
  ["<code>image ID x,y [WxH] \"/absolute/path.png\"</code>", "A picture from a file"],
  ["<code>mermaid \"flowchart LR\\n A-->B\"</code>", "An editable diagram from Mermaid"],
])}
<h2>Edit</h2>
${table(["Command", "Does"], [
  ["<code>move ID x,y</code> · <code>size ID WxH</code>", "Move or resize"],
  ["<code>label ID \"text\"</code>", "Change the text"],
  ["<code>color ID colour</code> · <code>fill ID colour|none</code>", "Change the stroke or fill colour"],
  ["<code>style ID solid|dashed|dotted</code> · <code>width ID thin|medium|bold</code>", "Change the line"],
  ["<code>front</code> · <code>back</code> · <code>forward</code> · <code>backward ID</code>", "Change the stacking order"],
  ["<code>lock</code> · <code>unlock</code> · <code>del ID</code>", "Lock, unlock or delete"],
  ["<code>group ID ID…</code> · <code>ungroup ID</code>", "Group or ungroup"],
  ["<code>duplicate ID NEWID x,y</code>", "Copy an item to a new place"],
  ["<code>flip h|v ID</code>", "Flip horizontally or vertically"],
  ["<code>clear</code> · <code>undo</code> · <code>redo</code>", "Clear the board, undo, redo"],
])}
<h2>Arrange</h2>
${table(["Command", "Does"], [
  ["<code>align left|center|right|top|middle|bottom ID ID…</code>", "Line items up"],
  ["<code>distribute x|y ID ID ID…</code>", "Space items evenly"],
])}
<h2>Style with set</h2>
<p><code>set ID,ID key=value …</code> or <code>set all key=value …</code>. The same <code>key=value</code> pairs can go at the end of any line that creates something.</p>
${table(["Key", "Values"], [
  ["<code>edges</code>", "<code>sharp</code>, <code>round</code>"],
  ["<code>fill</code>", "<code>hachure</code>, <code>cross</code>, <code>solid</code>, <code>zigzag</code>"],
  ["<code>bg</code> · <code>color</code>", "a colour, or <code>none</code> for bg"],
  ["<code>stroke</code>", "<code>solid</code>, <code>dashed</code>, <code>dotted</code>"],
  ["<code>width</code>", "<code>thin</code>, <code>medium</code>, <code>bold</code>"],
  ["<code>sloppiness</code>", "<code>architect</code> (neat), <code>artist</code>, <code>cartoonist</code> (loose)"],
  ["<code>opacity</code>", "<code>0</code> to <code>100</code>"],
  ["<code>font</code>", "<code>hand</code>, <code>normal</code>, <code>code</code>"],
  ["<code>size</code>", "<code>S</code>, <code>M</code>, <code>L</code>, <code>XL</code>"],
  ["<code>align</code> · <code>valign</code>", "<code>left</code>, <code>center</code>, <code>right</code> · <code>top</code>, <code>middle</code>, <code>bottom</code>"],
  ["<code>arrow</code>", "<code>sharp</code>, <code>round</code>, <code>elbow</code>. Name only arrows and lines here: in version 1.0.0, <code>set all arrow=…</code> fails if the board has anything else"],
  ["<code>start</code> · <code>end</code>", "<code>none</code>, <code>arrow</code>, <code>bar</code>, <code>circle</code>, <code>triangle</code>, <code>diamond</code>"],
  ["<code>link</code>", "a URL, in quotes"],
])}
<h2>Colours</h2>
<p><span class="swatch" style="--c:#1e1e1e"></span><code>black</code> <span class="swatch" style="--c:#e03131"></span><code>red</code> <span class="swatch" style="--c:#2f9e44"></span><code>green</code> <span class="swatch" style="--c:#1971c2"></span><code>blue</code> <span class="swatch" style="--c:#f08c00"></span><code>orange</code> <span class="swatch" style="--c:#6741d9"></span><code>purple</code>, or any <code>#rrggbb</code>. Named colours also give shapes a matching light fill.</p>
<h2>Text</h2>
<p>Put text in double quotes. Use <code>\\n</code> for a new line.</p>
<h2>A full example</h2>
${code(`frame s1 0,0 300x600 "Login"
text h1 30,60 "Welcome back" L
rect e 30,140 240x46 "Email"
rect p 30,206 240x46 "Password"
rect go 30,282 240x52 "Sign in" blue fill=solid
set all font=normal edges=sharp sloppiness=architect`, "board_draw")}`),

  doc("docs/prompts/", "Agents and MCP", "Prompt ideas", "Things to ask your agent once it's connected. Copy one and change the details.", "Prompts to use with Fruit Draw and your AI agent.", () => `
<h2>Understand code</h2>
${prompt("Read this project and draw its architecture on a new Fruit Draw board: apps, services, databases, and the calls between them.")}
${prompt("Draw a sequence diagram of what happens when a user signs in, using the real function names from this code.")}
${prompt("Draw the database tables in this project as boxes, with arrows for the foreign keys.")}
<h2>Design</h2>
${prompt("On a new board, draw a mobile settings screen in a 360x640 frame with a plain font and sharp edges.")}
${prompt("Read my wireframe board and list what's missing for empty, loading and error states. Add sticky notes where they go.")}
<h2>Think</h2>
${prompt("Here is my idea: … Put each feature, risk and open question on its own sticky note. Features green, risks red, questions orange.")}
${prompt("Read the board. Ask me one question at a time on the board until you know what version one must do.")}
<h2>Point and ask</h2>
<p>Select things on the board first. Your agent sees which ones are selected.</p>
${prompt("Look at what I selected on my Fruit Draw board and make it neater: align it, make the sizes match and use one colour per kind.")}
<h2>Ship</h2>
${prompt("Export the Architecture board as Mermaid and add it to the README under a new “Architecture” heading.")}
${prompt("Export my Plan board as a PDF and tell me where you saved it.")}`),

  doc("docs/architecture/", "Guides", "Architecture diagrams", "Let your agent read the code and draw it. Then you move things where they make sense.", "Draw software architecture diagrams with your AI agent and Fruit Draw.", (root) => `
${shot(root, "architecture", "A checkout system architecture diagram")}
<h2>1. Ask for a first draft</h2>
${prompt("Read this project and draw its architecture on a new Fruit Draw board called Architecture. Use blue for apps, green for services, orange for data stores. Label the arrows with what flows between them.")}
<h2>2. Fix it by hand</h2>
<p>Drag boxes into a layout that makes sense to you. Arrows stay attached. Add sticky notes for questions.</p>
<h2>3. Ask about it</h2>
${prompt("Read my Architecture board, including my sticky notes. Answer each question on a note next to it.")}
<h2>4. Keep it in the repo</h2>
${prompt("Export the Architecture board as Mermaid and as SVG, and link both from the README.")}`),

  doc("docs/wireframes/", "Guides", "Wireframes", "A frame is a screen. Put boxes and text inside it, then connect the screens.", "Make wireframes with Fruit Draw and your AI agent.", (root) => `
${shot(root, "wireframe", "Three phone screens: login, home and detail")}
<h2>Prompts to try</h2>
${prompt("On a new Fruit Draw board called Wireframes, draw a mobile login screen in a 300x600 frame: title, email, password, a primary button and a forgot-password link. Use sharp edges and a plain font.")}
${prompt("Add a home and a detail screen to the right and connect them with labelled arrows to show the flow.")}
${prompt("Read my wireframe board and list what's missing for empty, loading and error states.")}
<h2>Tips</h2>
<ul>
<li><b>Plain look:</b> ask for <code>font=normal edges=sharp sloppiness=architect</code>, or set it in the style panel.</li>
<li><b>Moving a frame moves its contents</b>, so lay out whole screens at once.</li>
<li><b>Hand it over:</b> export the board as PNG for a design review, or ask your agent to build the screens from it.</li>
</ul>`),

  doc("docs/planning/", "Guides", "Ideate and plan", "Start messy on sticky notes, then turn them into a plan.", "Go from a rough idea to a plan with Fruit Draw and your AI agent.", (root) => `
<h2>1. Brain-dump</h2>
${prompt("Here is my idea: … Put each feature, risk and open question on its own sticky note on a new board. Features green, risks red, questions orange.")}
${shot(root, "brainstorm", "Sticky notes for features, risks and questions")}
<h2>2. Decide</h2>
${prompt("Read the board. Ask me, one question at a time on the board, until you know what version one must do.")}
<p>Each question appears on your board with answer buttons. Click one, or type your own answer.</p>
<h2>3. Plan</h2>
${prompt("Make a new board called Plan with three frames: Now, Next, Later. Place the work in them and draw the dependencies.")}
${shot(root, "plan", "A plan with Now, Next and Later frames")}
<h2>4. Build</h2>
${prompt("Start on the first item in Now. When it's done, move it to a Done frame on the Plan board.")}`),

  doc("docs/privacy/", "Help", "Privacy", "Fruit Draw keeps your boards on your computer. Agents only get in when you let them.", "How Fruit Draw handles your boards and agent access.", () => `
<h2>Open source</h2>
<p>Fruit Draw is free and open source under the MIT licence, so you can check what it does in the <a href="${REPO}">source code</a>.</p>
<h2>No network, no account</h2>
<p>Fruit Draw makes no network requests. There's no account, no cloud sync, no analytics and no tracking. It works the same with Wi-Fi off.</p>
<p>This website (not the app) uses Cloudflare Web Analytics to count visits. It uses no cookies.</p>
<h2>Where boards are kept</h2>
<p>Boards are saved inside the app's own data folder on your computer. <code>.fruitdraw</code> files go wherever you save them. Agent exports go to <b>Documents/Fruit Draw</b>.</p>
<h2>Agent access</h2>
<ul>
<li><b>Off by default.</b> Agents can connect only after you turn on <b>Allow agents</b>. Turn it off and access stops straight away.</li>
<li><b>Local only.</b> Agents reach the app through a private local socket (a named pipe on Windows), not a network port. Other computers can't connect.</li>
<li><b>You approve deletes.</b> If an agent wants to delete a board, Fruit Draw asks you first.</li>
<li><b>Pictures only.</b> An agent can place image files on a board, but can't use that to read other files.</li>
<li><b>Settings only when you click.</b> One-click setup changes an agent's settings file only when you press Connect, and keeps everything else in it.</li>
</ul>
${callout("warn", "What your agent sends", "When an agent reads a board, that text goes to the agent's own AI provider, like anything else you give it. Don't put secrets on a board you share with an agent.")}`),

  doc("docs/troubleshooting/", "Help", "Troubleshooting", "Most problems are fixed by checking three things.", "Fix problems connecting an agent to Fruit Draw.", (root) => `
<h2>My agent can't connect</h2>
${steps([
  "<b>Is Fruit Draw open?</b> The agent talks to the running app.",
  "<b>Is Allow agents on?</b> Click <b>MCP</b> and check the switch. The button reads <b>MCP on</b> when it is.",
  "<b>Did you restart the agent?</b> Most agents load MCP servers only when they start.",
])}
<p>If the agent says <i>“Cannot reach Fruit Draw. Open the app, click MCP and turn on ‘Allow agents’.”</i>, one of the first two is the cause.</p>
<h2>It worked, then stopped after I moved the app</h2>
<p>The agent remembers where the app was. Open <b>MCP</b> and press <b>Reconnect</b> next to your agent, or copy the new command from the <b>Manual</b> tab.</p>
<h2>My agent says “not found” in the one-click list</h2>
<p>Fruit Draw didn't find that agent's settings on this computer. Use the <b>Manual</b> tab or paste the <b>setup prompt</b> into the agent. <a href="${root}docs/connect/#manual-setup">Manual setup</a></p>
<h2>My agent isn't in the list</h2>
<p>Any agent that supports MCP works. Paste the setup prompt from the app, or add a local (stdio) server with the values from <b>Manual → Any MCP client</b>.</p>
<h2>Questions on the board time out</h2>
<p>Some agents stop waiting after a short time. In Codex, set <code>tool_timeout_sec = 300</code> for the fruit-draw server in <code>~/.codex/config.toml</code>.</p>
<h2>The toolbar disappeared</h2>
<p>Press ${kbd("⌘", "\\")} (or ${kbd("Ctrl", "\\")}) to bring it back, or turn off <b>Focus mode</b> in Customize.</p>`),

  doc("docs/faq/", "Help", "FAQ", "Short answers to common questions.", "Frequently asked questions about Fruit Draw.", (root) => `
<h2>Is Fruit Draw free?</h2><p>Yes. It is free and open source: no premium plan, no account and no limits.</p>
<h2>Is it open source?</h2><p>Yes, under the MIT licence, copyright Fruit Labs. The code is on <a href="${REPO}">GitHub</a>, and you can <a href="${root}docs/build/">build it from source</a>. The Fruit Draw name and logo are protected trademarks.</p>
<h2>Why does my computer warn me about the installer?</h2><p>The installers are not signed yet. <a href="${root}docs/install/">Install help</a> shows how to open Fruit Draw the first time.</p>
<h2>Which AI agents can use it?</h2><p>Any agent that supports MCP. Claude Code, Codex, Cursor, Gemini CLI, OpenCode, VS Code and Claude Desktop have ready-made setups, and any other agent can connect itself with the setup prompt. <a href="${root}docs/connect/">Connect an agent</a></p>
<h2>Does it need the internet?</h2><p>No. Your agent may need it to reach its own AI provider, but Fruit Draw doesn't.</p>
<h2>Can several agents use it at once?</h2><p>Yes. Each connected agent talks to the same open app.</p>
<h2>Can my agent see all my boards?</h2><p>While <b>Allow agents</b> is on, yes: it can list and read them. Turn it off when you don't want that.</p>
<h2>Which systems does it run on?</h2><p>macOS (Apple Silicon and Intel), Windows (x64 and ARM64) and Linux (x64 and ARM64, as AppImage or .deb).</p>
<h2>Can I open files from other whiteboard apps?</h2><p>Fruit Draw opens <code>.fruitdraw</code> files, and older <code>.fdraw</code> and <code>.fboard</code> files. For diagrams from elsewhere, paste Mermaid into <b>Diagram from text</b>.</p>
<h2>Who makes it?</h2><p>Fruit Labs. The drawing engine is also open source under the MIT licence; the notices ship with the app.</p>`),
];

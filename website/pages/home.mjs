import { AGENTS, icon, logoMark, prompt, REPO, scribble, shot, tabs } from "../lib.mjs";

const SETUP_PROMPT = "Read my Fruit Draw board, then sketch the architecture of this project on it.";

const capabilities = [
  ["BookOpen", "grape", "Reads every board", "One short line per item, so it costs a few hundred characters, not a picture."],
  ["PenLine", "tangerine", "Draws and edits", "Boxes, notes, frames, arrows, pen, images and Mermaid. Moves, styles and aligns them too."],
  ["MousePointerClick", "blueberry", "Sees what you select", "Select a few things and say “fix these”. Your agent knows which ones you mean."],
  ["LayoutGrid", "cherry", "Manages your boards", "Makes, opens, renames and imports boards. It asks you before it deletes one."],
  ["ScanEye", "kiwi", "Checks its own work", "It can take a screenshot of the board to check the layout before it says it’s done."],
  ["FileOutput", "plum", "Exports for you", "PNG, SVG, PDF, Mermaid or a .fruitdraw file, saved to Documents/Fruit Draw."],
];

const yours = [
  ["Shapes", "tangerine", "17 drawing tools", "Pen, text, sticky notes, boxes, circles, diamonds, arrows, frames, images, fill, lasso and a laser pointer."],
  ["Sparkles", "grape", "Sketch to shape", "Draw a rough circle or box and it becomes a clean one."],
  ["Workflow", "blueberry", "Diagrams from text", "Paste Mermaid and get an editable diagram. Export it back to Mermaid too."],
  ["LayoutGrid", "kiwi", "Many boards", "Every board saves itself as you work. Open, copy and rename them from one list."],
  ["PanelsTopLeft", "cherry", "Toolbar anywhere", "Left, right, top or bottom. Hide tools you never use and reorder the rest."],
  ["Languages", "plum", "Your language", "Light, dark or system theme, and the menus in dozens of languages."],
];

const tile = ([ic, color, title, text]) => `<div class="card"><span class="tile ${color}">${icon(ic)}</span><strong>${title}</strong><p>${text}</p></div>`;

const usecases = (root) => tabs([
  { label: `${icon("Network", 16)} Architecture`, body: `<div class="usecase">${shot(root, "architecture", "A checkout system diagram drawn by an agent")}<div><h3>Map how your system fits together</h3><p>Ask your agent to read your code and draw it. Then drag things where you want them and ask what's missing.</p>${prompt("Read this project and draw its architecture on a new Fruit Draw board: apps, services, databases, and the calls between them.")}</div></div>` },
  { label: `${icon("Smartphone", 16)} Wireframes`, body: `<div class="usecase">${shot(root, "wireframe", "Three phone screen wireframes connected by arrows")}<div><h3>Plan screens before you build them</h3><p>Each frame is a screen. Your agent lays out the parts and the flow between them, and you adjust them by hand.</p>${prompt("On a new Fruit Draw board, draw a login, home and detail screen as 300x600 frames with a plain font and sharp edges. Connect them with labelled arrows.")}</div></div>` },
  { label: `${icon("StickyNote", 16)} Brainstorm`, body: `<div class="usecase">${shot(root, "brainstorm", "Sticky notes grouped into features, risks and questions")}<div><h3>Get the mess out of your head</h3><p>Talk through an idea. Your agent puts every feature, risk and question on its own sticky note.</p>${prompt("Here is my idea: … Put each feature, risk and open question on its own sticky note. Features green, risks red, questions orange.")}</div></div>` },
  { label: `${icon("ListChecks", 16)} Plan`, body: `<div class="usecase">${shot(root, "plan", "A plan with Now, Next and Later frames")}<div><h3>Turn ideas into a plan</h3><p>Your agent sorts the work into Now, Next and Later, and draws what depends on what.</p>${prompt("Read my Idea dump board. Make a new board called Plan with Now, Next and Later frames, place the work in them and draw the dependencies.")}</div></div>` },
], "Things you can draw");

export const home = {
  path: "", kind: "home",
  title: "Fruit Draw: the offline whiteboard any AI agent can draw on",
  description: "Sketch ideas and build diagrams on your computer. Claude Code, Codex, Cursor and any AI agent that supports MCP can read, draw and edit your boards. Free and open source, offline, for macOS, Windows and Linux.",
  body: (root) => `
<section class="hero">
  <div class="hero-copy">
    <p class="eyebrow"><span class="dot"></span>Free and open source · Works offline · macOS, Windows, Linux</p>
    <h1>Sketch ideas.<br><span class="scrawl">Build diagrams.</span></h1>
    <p class="lead">A whiteboard that lives on your computer. Draw it yourself, or let <b>any AI agent that supports MCP</b> read your boards, draw on them and edit them with you.</p>
    <div class="actions">
      <a class="btn big" href="${root}download/">${icon("Download", 18)}<span>Download</span></a>
      <a class="btn big soft" href="${root}docs/connect/">${icon("Plug", 18)}<span>Connect your agent</span></a>
    </div>
    <p class="unsigned">The installers are not signed yet, so your computer warns you the first time. <a href="${root}docs/install/">How to open it</a></p>
  </div>
  <div class="hero-chat" aria-hidden="true">
    <div class="glass chat">
      <p class="who">${icon("User", 14)} You</p>
      <p class="bubble me">Sketch how checkout works in this project on Fruit Draw.</p>
      <p class="who">${icon("Bot", 14)} Your agent</p>
      <p class="bubble">Done: 8 parts and 7 arrows on a board called “Checkout system”. Should I add the payment provider too?</p>
    </div>
    <div class="glass read">
      <p class="who">${icon("Terminal", 14)} board_read</p>
<pre>web rect 0,0 220x84 "Web app" blue
api rect 360,100 220x84 "API gateway" green
a1 arrow web>api "HTTPS"
db ellipse 1060,120 200x96 "Postgres" orange</pre>
    </div>
  </div>
</section>

<section class="product" aria-label="Fruit Draw with a diagram drawn by an agent">
  <div class="glow"></div>
  ${shot(root, "architecture", "Fruit Draw showing a checkout system diagram that an agent drew", "window", true)}
</section>

<section class="works-with">
  <h2>Works with any AI agent that supports MCP</h2>
  <p>One-click setup for the popular ones. A ready-made prompt for everything else: your agent connects itself.</p>
  <ul class="chips">${AGENTS.map((a) => `<li>${icon("Check", 14)}${a}</li>`).join("")}<li class="any">${icon("Plus", 14)}Any MCP agent</li></ul>
</section>

<section class="steps" id="how" aria-label="How it works">
  <div class="stand on-tangerine">${scribble()}
    <h2>1. Install</h2><p>Download Fruit Draw for your computer. No account, no sign-in.</p>
    <div class="step-end"><div class="mini glass-white"><span class="app-icon"><img src="${root}assets/favicon.svg" alt=""></span><div><strong>Fruit Draw</strong><small>macOS · Windows · Linux</small></div><a class="btn small" href="${root}download/">Get it</a></div></div>
  </div>
  <div class="stand on-grape">${scribble()}
    <h2>2. Connect</h2><p>Click <b>MCP</b>, turn on <b>Allow agents</b> and press <b>Connect</b> next to your agent. Or paste the setup prompt into any agent.</p>
    <div class="step-end"><div class="mini glass-white list">
      <div class="row"><span>Claude Code</span><em class="on">${icon("Check", 14)} Connected</em></div>
      <div class="row"><span>Codex</span><em>Connect</em></div>
      <div class="row"><span>Cursor</span><em>Connect</em></div>
      <div class="row"><span>Any MCP agent</span><em>Setup prompt</em></div>
    </div></div>
  </div>
  <div class="stand on-ink">${scribble()}
    <h2>3. Ask</h2><p>Keep Fruit Draw open and ask your agent to read or draw. Try this one:</p>
    <div class="step-end">${prompt(SETUP_PROMPT)}</div>
  </div>
</section>

<section class="block">
  <h2>Your agent works on the board with you</h2>
  <p class="lead">Anything you can do in Fruit Draw, your agent can do too, through seven simple tools.</p>
  <div class="bento">
    <div class="bento-big">
      ${shot(root, "ask", "An agent asking a question on the board, with answer buttons")}
      <div class="bento-text"><span class="tile cherry">${icon("MessageCircleQuestion")}</span><div><strong>It asks before it guesses</strong><p>Your agent can put a question on your board and wait. You click an answer or type one.</p></div></div>
    </div>
    ${capabilities.map(tile).join("")}
  </div>
</section>

<section class="block">
  <h2>Things you can draw</h2>
  <p class="lead">Every picture here was drawn by an agent, using the prompt next to it.</p>
  ${usecases(root)}
</section>

<section class="block split">
  <div>
    <h2>A real whiteboard, for you too</h2>
    <p class="lead">You don't need an agent to use it. Fruit Draw is a full, fast whiteboard with the tools where you want them.</p>
    <div class="features">${yours.map(tile).join("")}</div>
  </div>
  ${shot(root, "customize", "The Customize panel: toolbar position, theme, background, grid and tools")}
</section>

<section class="privacy on-ink">${scribble()}
  <h2>Your boards stay on your computer</h2>
  <div class="privacy-grid">
    <div>${icon("WifiOff", 26)}<strong>Works offline</strong><p>Fruit Draw makes no network requests. No account, no cloud, no tracking.</p></div>
    <div>${icon("Lock", 26)}<strong>Agents are off until you say so</strong><p>Agents can only connect after you turn on <b>Allow agents</b>. Turn it off and access stops.</p></div>
    <div>${icon("HardDrive", 26)}<strong>A private link</strong><p>Agents talk to the app through a local socket on your computer, not a network port. They ask you before they delete a board.</p></div>
  </div>
  <p class="note">What an agent reads from a board goes to that agent's own AI provider, like anything else you give it. <a href="${root}docs/privacy/">Read the privacy page</a></p>
</section>

<section class="block">
  <h2>For every computer</h2>
  <div class="platforms">
    <a class="card" href="${root}download/"><span class="tile ink">${logoMark("apple")}</span><strong>macOS</strong><p>Apple Silicon and Intel</p></a>
    <a class="card" href="${root}download/"><span class="tile blueberry">${logoMark("windows")}</span><strong>Windows</strong><p>x64 and ARM64</p></a>
    <a class="card" href="${root}download/"><span class="tile kiwi">${logoMark("linux")}</span><strong>Linux</strong><p>AppImage and .deb, x64 and ARM64</p></a>
  </div>
</section>

<section class="block faq">
  <h2>Questions</h2>
  <details><summary>Is it really free?</summary><p>Yes. It is free and open source: no premium plan, no account and no limits on boards.</p></details>
  <details><summary>Is it open source?</summary><p>Yes, under the MIT licence, copyright Fruit Labs. The code is on <a href="${REPO}">GitHub</a>, and you can <a href="${root}docs/build/">build it yourself</a>. The Fruit Draw name and logo are protected trademarks.</p></details>
  <details><summary>Which agents can connect?</summary><p>Any AI agent that supports MCP (the Model Context Protocol). Claude Code, Codex, Cursor, Gemini CLI, OpenCode, VS Code and Claude Desktop have ready-made setups. For any other agent, paste the setup prompt from the app and it connects itself. <a href="${root}docs/connect/">See how</a></p></details>
  <details><summary>Do I need the internet?</summary><p>No. Fruit Draw works fully offline. Your agent may need the internet to reach its own AI provider.</p></details>
  <details><summary>Can I use it without an agent?</summary><p>Yes. It's a complete whiteboard on its own.</p></details>
  <details><summary>Where are my boards saved?</summary><p>Inside the app on your computer, automatically. Save a <code>.fruitdraw</code> file whenever you want a copy you can move or share.</p></details>
  <p class="more"><a href="${root}docs/faq/">More questions ${icon("ArrowRight", 16)}</a></p>
</section>

<section class="cta on-tangerine">${scribble()}
  <h2>Draw with your agent today.</h2>
  <p>Free and open source, offline, and ready for any AI agent that supports MCP.</p>
  <div class="actions"><a class="btn big white" href="${root}download/">${icon("Download", 18)}<span>Download Fruit Draw</span></a><a class="btn big ghost" href="${root}docs/">Read the docs</a></div>
</section>`,
};


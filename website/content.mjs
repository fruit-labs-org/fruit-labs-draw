// Every page of the site, in order. Docs pages are in pages/docs.mjs, the homepage in pages/home.mjs.
import { home } from "./pages/home.mjs";
import { docPages, GROUPS } from "./pages/docs.mjs";
import { icon, REPO, scribble } from "./lib.mjs";

export { GROUPS };

// Names must match `artifactName` in package.json.
const PLATFORMS = [
  { name: "macOS", ic: "Laptop", color: "ink", note: "Apple Silicon and Intel", builds: [["Apple Silicon", "mac-arm64.dmg"], ["Intel", "mac-x64.dmg"]] },
  { name: "Windows", ic: "Monitor", color: "blueberry", note: "x64 and ARM64", builds: [["x64 (Intel and AMD)", "windows-x64.exe"], ["ARM64", "windows-arm64.exe"]] },
  { name: "Linux", ic: "Terminal", color: "kiwi", note: "AppImage or .deb, x64 and ARM64", builds: [["x64 AppImage", "linux-x86_64.AppImage"], ["x64 .deb", "linux-amd64.deb"], ["ARM64 AppImage", "linux-arm64.AppImage"], ["ARM64 .deb", "linux-arm64.deb"]] },
];

const download = {
  path: "download/", kind: "page", title: "Download Fruit Draw for macOS, Windows and Linux",
  description: "Download Fruit Draw, the free and open source offline whiteboard any AI agent can draw on. For macOS, Windows and Linux, on x64 and ARM64.",
  body: (root, release) => `
<section class="phead big on-tangerine">${scribble()}
  <p class="crumb">Download</p>
  <h1>Get Fruit Draw</h1>
  <p class="lead">Free and open source, with no account. Pick your computer below.</p>
</section>
<div class="platform-grid">
${PLATFORMS.map((p) => `<div class="card platform"><span class="tile ${p.color}">${icon(p.ic)}</span><strong>${p.name}</strong><p>${p.note}</p>
<div class="dl">${p.builds.map(([label, file]) => `<a class="btn" href="${release}/Fruit-Draw-${file}">${icon("Download", 16)}<span>${label}</span></a>`).join("")}</div></div>`).join("")}
</div>
<section class="block narrow">
  <h2>Opening it the first time</h2>
  <p>The installers are not signed yet, so your computer warns you once.</p>
  <div class="features">
    <div class="card"><strong>Mac</strong><p>Try to open it, then go to System Settings → Privacy &amp; Security → Open Anyway. If macOS says the app is damaged, run <code>xattr -cr "/Applications/Fruit Draw.app"</code> in Terminal.</p></div>
    <div class="card"><strong>Windows</strong><p>If SmartScreen appears, click More info → Run anyway.</p></div>
    <div class="card"><strong>Linux</strong><p>Make the AppImage executable with <code>chmod +x</code>. It may need <code>libfuse2</code>.</p></div>
  </div>
  <p class="more"><a href="${root}docs/install/">Full steps ${icon("ArrowRight", 16)}</a> <a href="${REPO}/releases">All releases ${icon("ArrowRight", 16)}</a> <a href="${root}docs/build/">Build from source ${icon("ArrowRight", 16)}</a></p>
</section>
<section class="block narrow">
  <h2>Which one do I need?</h2>
  <div class="features">
    <div class="card"><strong>Mac</strong><p>Apple menu → About This Mac. “Apple M…” means Apple Silicon. “Intel” means Intel.</p></div>
    <div class="card"><strong>Windows</strong><p>Settings → System → About → System type.</p></div>
    <div class="card"><strong>Linux</strong><p>Run <code>uname -m</code>. <code>x86_64</code> is x64, <code>aarch64</code> is ARM64.</p></div>
  </div>
  <p class="more"><a href="${root}docs/install/">Install help ${icon("ArrowRight", 16)}</a> <a href="${root}docs/connect/">Connect an agent ${icon("ArrowRight", 16)}</a></p>
</section>`,
};

export const pages = [home, download, ...docPages];

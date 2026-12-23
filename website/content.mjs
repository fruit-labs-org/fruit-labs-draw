// Every page of the site, in order. Docs pages are in pages/docs.mjs, the homepage in pages/home.mjs.
import { home } from "./pages/home.mjs";
import { docPages, GROUPS } from "./pages/docs.mjs";
import { entries } from "./changelog.mjs";
import { esc, icon, logoMark, REPO, scribble } from "./lib.mjs";

export { GROUPS };

// Names must match `artifactName` in package.json.
const PLATFORMS = [
  { name: "macOS", logo: "apple", color: "ink", note: "Apple Silicon and Intel", builds: [["Apple Silicon", "M1 and newer", "mac-arm64.dmg"], ["Intel", "Older Macs", "mac-x64.dmg"]] },
  { name: "Windows", logo: "windows", color: "blueberry", note: "64-bit installer", builds: [["x64", "Intel and AMD", "windows-x64.exe"], ["ARM64", "Windows on ARM", "windows-arm64.exe"]] },
  { name: "Linux", logo: "linux", color: "kiwi", note: "AppImage or .deb", builds: [["x64", "AppImage", "linux-x86_64.AppImage"], ["x64", "Debian, Ubuntu", "linux-amd64.deb"], ["ARM64", "AppImage", "linux-arm64.AppImage"], ["ARM64", "Debian, Ubuntu", "linux-arm64.deb"]] },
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
${PLATFORMS.map((p) => `<div class="card platform"><div class="platform-head"><span class="tile ${p.color}">${logoMark(p.logo)}</span><div><strong>${p.name}</strong><p>${p.note}</p></div></div>
<ul class="dl">${p.builds.map(([label, hint, file]) => `<li><a href="${release}/Fruit-Draw-${file}"><span><b>${label}</b><small>${hint}</small></span><em>.${file.split(".").pop()}</em>${icon("Download", 18)}</a></li>`).join("")}</ul></div>`).join("")}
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

const day = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const inline = (text) => esc(text).replace(/`([^`]+)`/g, "<code>$1</code>");

const changes = {
  path: "changelog/", kind: "page", title: "Changelog | Fruit Draw",
  description: "What changed in Fruit Draw and on its website, newest first.",
  body: () => `
<section class="phead big on-tangerine">${scribble()}
  <h1>Changelog</h1>
  <p class="lead">What changed in the app and on this website, newest first.</p>
</section>
<div class="prose changelog">
${entries.map((e) => `<section><h2>${e.version}</h2>${e.date ? `<p class="when"><time datetime="${e.date}">${day(e.date)}</time></p>` : `<p class="when">Not released yet</p>`}
<ul>${e.source.map((c) => `<li>${inline(c)}</li>`).join("")}</ul></section>`).join("\n")}
</div>
<p class="more"><a href="${REPO}/releases">All releases ${icon("ArrowRight", 16)}</a></p>`,
};

export const pages = [home, download, changes, ...docPages];

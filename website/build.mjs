// Static site for draw.fruitlabs.online. No framework: `node website/build.mjs` writes website/out.
// Download buttons point at the latest GitHub release; set RELEASE_BASE to use another folder.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pages, GROUPS } from "./content.mjs";
import { changelog } from "./changelog.mjs";
import { esc, icon, REPO, scribble } from "./lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "out");
const SITE = "https://draw.fruitlabs.online";
const release = (process.env.RELEASE_BASE || `${REPO}/releases/latest/download`).replace(/\/$/, "");
const { version } = JSON.parse(readFileSync(join(here, "../package.json"), "utf8"));

const docs = pages.filter((p) => p.kind === "doc");
const slug = (text) => text.toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const plain = (html) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

// Give every h2 an id and collect them for "On this page".
const withIds = (html) => {
  const used = new Set();
  const heads = [];
  const body = html.replace(/<h2( id="([^"]+)")?>([\s\S]*?)<\/h2>/g, (_m, _a, given, text) => {
    let id = given || slug(text) || "section";
    for (let n = 2; used.has(id); n++) id = `${slug(text)}-${n}`;
    used.add(id);
    heads.push({ id, text: plain(text) });
    return `<h2 id="${id}"><a class="anchor" href="#${id}" aria-label="Link to this section">#</a>${text}</h2>`;
  });
  return { body, heads };
};

const logo = (root, height = 28) =>
  `<img class="lt" src="${root}assets/lockup-light.svg" alt="Fruit Draw" height="${height}"><img class="dk" src="${root}assets/lockup-dark.svg" alt="Fruit Draw" height="${height}">`;

const sidebar = (root, path) => GROUPS.map((group) => `<p class="side-title">${group}</p>
${docs.filter((d) => d.group === group).map((d) => `<a href="${root}${d.path}"${d.path === path ? ' aria-current="page"' : ""}>${d.nav}</a>`).join("\n")}`).join("\n");

const pager = (root, path) => {
  const i = docs.findIndex((d) => d.path === path);
  const prev = docs[i - 1];
  const next = docs[i + 1];
  return `<nav class="pager" aria-label="Previous and next page">
${prev ? `<a class="prev" href="${root}${prev.path}"><small>${icon("ArrowLeft", 14)} Previous</small><span>${prev.nav}</span></a>` : "<span></span>"}
${next ? `<a class="next" href="${root}${next.path}"><small>Next ${icon("ArrowRight", 14)}</small><span>${next.nav}</span></a>` : "<span></span>"}
</nav>`;
};

const layout = (page) => {
  const { path, title, description, kind } = page;
  const root = "../".repeat(path.split("/").filter(Boolean).length) || "./";
  const isDoc = kind === "doc";
  const raw = page.body(root, release);
  const { body, heads } = isDoc ? withIds(raw) : { body: raw, heads: [] };
  const top = [["docs/", "Docs", path.startsWith("docs/") && !path.startsWith("docs/connect/")], ["docs/connect/", "Connect an agent", path.startsWith("docs/connect/")], ["download/", "Download", path === "download/"]];
  const link = ([href, name, on]) => `<a href="${root}${href}"${on ? ' aria-current="page"' : ""}>${name}</a>`;
  // On small screens the header links live in this menu; the docs list only exists on docs pages.
  const siteLinks = `<div class="side-site">${[["", "Home", kind === "home"], ...top, ["changelog/", "Changelog", path === "changelog/"]].filter(([, , on]) => !isDoc || !on).map(link).join("")}<a href="${REPO}">GitHub</a></div>`;
  const main = isDoc ? `<div class="layout">
<nav class="side" id="side" aria-label="Documentation">${siteLinks}${sidebar(root, path)}</nav>
<main id="main" tabindex="-1">
<div class="phead on-${page.color || "tangerine"}">${scribble()}<p class="crumb">Docs · ${page.group}</p><h1>${page.nav}</h1>${page.lead ? `<p class="lead">${page.lead}</p>` : ""}</div>
<article class="prose">${body}</article>
${pager(root, path)}
</main>
${heads.length > 1 ? `<nav class="toc" aria-label="On this page"><p>On this page</p>${heads.map((h) => `<a href="#${h.id}">${esc(h.text)}</a>`).join("")}</nav>` : "<span></span>"}
</div>` : `<nav class="side site-only" id="side" aria-label="Menu">${siteLinks}</nav><main id="main" tabindex="-1" class="${kind === "home" ? "home" : "page"}">${body}</main>`;

  return `<!doctype html>
<html lang="en" data-root="${root}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="website"><meta property="og:site_name" content="Fruit Draw"><meta property="og:url" content="${SITE}/${path}">
<meta property="og:image" content="${SITE}/assets/og.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${SITE}/${path}">
<script type="application/ld+json">${JSON.stringify(kind === "home" ? [
  { "@context": "https://schema.org", "@type": "WebSite", name: "Fruit Draw", url: `${SITE}/` },
  { "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Fruit Draw", description, url: `${SITE}/`, image: `${SITE}/assets/og.jpg`, applicationCategory: "DesignApplication", operatingSystem: "macOS, Windows, Linux", softwareVersion: version, downloadUrl: `${SITE}/download/`, license: `${REPO}/blob/main/LICENSE`, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, publisher: { "@type": "Organization", name: "Fruit Labs" } },
] : { "@context": "https://schema.org", "@type": "WebPage", name: title, description, url: `${SITE}/${path}` })}</script>
<script>try{var t=localStorage.getItem("fdraw-theme");if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
<link rel="icon" href="${root}assets/favicon.ico" sizes="48x48"><link rel="icon" href="${root}assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}assets/apple-touch-icon.png"><link rel="manifest" href="${root}assets/site.webmanifest">
<meta name="theme-color" content="#FF5A36">
<link rel="preload" href="${root}assets/dm-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${root}assets/tokens.css"><link rel="stylesheet" href="${root}assets/site.css">
<noscript><link rel="stylesheet" href="${root}assets/noscript.css"></noscript>
</head>
<body class="${isDoc ? "is-doc" : ""}">
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <button type="button" class="icon-btn menu-btn" data-menu aria-controls="side" aria-expanded="false" aria-label="Menu">${icon("Menu")}</button>
  <a class="brand" href="${root}" aria-label="Fruit Draw home">${logo(root)}</a>
  <nav class="top-nav" aria-label="Main">${top.map(([href, name, on]) => `<a class="top-link" href="${root}${href}"${on ? ' aria-current="page"' : ""}>${name}</a>`).join("")}</nav>
  <span class="top-end">
    <button type="button" class="icon-btn search-btn" data-search aria-label="Search the docs">${icon("Search", 18)}<span>Search</span><kbd aria-hidden="true" data-keys="⌘K"></kbd></button>
    <a class="icon-btn repo-btn" href="${REPO}" aria-label="Fruit Draw on GitHub" title="Source code on GitHub">${icon("Code", 18)}</a>
    <button type="button" class="icon-btn" data-theme-toggle aria-label="Switch light or dark">${icon("Moon", 18)}</button>
    <a class="btn small" href="${root}download/">${icon("Download", 16)}<span>Download</span></a>
  </span>
</header>
${main}
<footer class="foot">
  <div class="foot-brand">${logo(root, 30)}<p>Sketch ideas. Build diagrams.<br>A free and open source, offline whiteboard that any AI agent with MCP can draw on.</p><p class="small">Version ${version} · © Fruit Labs.</p><p class="small"><a href="${REPO}/blob/main/LICENSE">MIT licence</a>, © Fruit Labs. The Fruit Draw name and logo are protected trademarks.</p></div>
  <nav aria-label="Footer">
    <div><strong>Product</strong><a href="${root}">Home</a><a href="${root}download/">Download</a><a href="${root}changelog/">Changelog</a><a href="${root}docs/privacy/">Privacy</a></div>
    <div><strong>Docs</strong><a href="${root}docs/">Getting started</a><a href="${root}docs/shortcuts/">Shortcuts</a><a href="${root}docs/faq/">FAQ</a></div>
    <div><strong>Open source</strong><a href="${REPO}">GitHub</a><a href="${REPO}/releases">Releases</a><a href="${root}docs/build/">Build from source</a><a href="${REPO}/blob/main/LICENSE">MIT licence</a></div>
    <div><strong>Agents</strong><a href="${root}docs/connect/">Connect an agent</a><a href="${root}docs/agents/">What agents can do</a><a href="${root}docs/board-language/">Board language</a></div>
  </nav>
</footer>
<dialog class="search" aria-label="Search the docs">
  <form method="dialog" class="search-box">${icon("Search", 18)}<input type="search" placeholder="Search the docs" aria-label="Search the docs" autocomplete="off" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="search-results"><button class="icon-btn" aria-label="Close search">${icon("X", 18)}</button></form>
  <div class="results" id="search-results" role="listbox" aria-label="Results"></div>
</dialog>
<script src="${root}assets/site.js" defer></script>
<!-- Cloudflare Web Analytics --><script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "6bd46cb060b84a7b9a60c5efa467e4aa"}'></script><!-- End Cloudflare Web Analytics -->
</body>
</html>`;
};

rmSync(out, { recursive: true, force: true });
cpSync(join(here, "assets"), join(out, "assets"), { recursive: true });
const index = [];
for (const page of pages) {
  mkdirSync(join(out, page.path), { recursive: true });
  const html = layout(page);
  if (html.includes("${")) throw new Error(`${page.path || "home"}: an unfilled \${…} is in the page text`);
  writeFileSync(join(out, page.path, "index.html"), html);
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>")).replace(/<nav class="pager"[\s\S]*?<\/nav>/, "");
  const sections = [...main.matchAll(/<h2 id="([^"]+)">[\s\S]*?<\/a>([\s\S]*?)<\/h2>/g)].map((m) => ({ id: m[1], text: plain(m[2]) }));
  index.push({ title: page.nav || page.title, group: page.group || "", path: page.path, sections, text: plain(main.replace(/<a class="anchor"[\s\S]*?<\/a>/g, "")) });
}
writeFileSync(join(out, "changelog.json"), JSON.stringify(changelog(version), null, 2) + "\n");
writeFileSync(join(out, "search.json"), JSON.stringify(index));
writeFileSync(join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `<url><loc>${SITE}/${p.path}</loc></url>`).join("\n")}\n</urlset>\n`);
writeFileSync(join(out, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
cpSync(join(out, "assets/_headers"), join(out, "_headers"));
// Served for any unknown address, at any depth, so its links start at the site root.
writeFileSync(join(out, "404.html"), layout({ path: "", kind: "page", title: "Page not found | Fruit Draw", description: "This page does not exist.",
  body: () => `<section class="phead big on-tangerine"><h1>Page not found</h1><p class="lead">That address has nothing on it.</p></section><p class="more"><a href="/">Home</a><a href="/docs/">Docs</a><a href="/download/">Download</a></p>` })
  .replace(/<meta property="og:url"[^>]*>/, "").replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">').replace(/(href|src)="\.\//g, '$1="/').replace('data-root="./"', 'data-root="/"'));
console.log(`built ${pages.length} pages into website/out (downloads from ${release})`);

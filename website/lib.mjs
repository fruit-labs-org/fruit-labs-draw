// Small HTML helpers shared by the pages. Everything renders at build time.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as Lucide from "lucide-react";

export const REPO = "https://github.com/fruit-labs-org/fruit-labs-draw";

export const esc = (text) => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

export const icon = (name, size = 20) => {
  const Icon = Lucide[name];
  if (!Icon) throw new Error(`No icon called ${name}`);
  return renderToStaticMarkup(createElement(Icon, { size, "aria-hidden": "true", strokeWidth: 2 }));
};

// The Fruit Draw mark (a pen drawing a scribble), for decoration only.
export const scribble = (cls = "crop") => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true"><g transform="translate(3 -2)"><path d="M31 35 C25 42 17 31 11 38 C6 44 16 47 22 49 C29 52 29 58 21 58" fill="none" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/><g transform="rotate(45 34 32)"><path class="fill" d="M34 32 L29 23 L39 23 Z" stroke-width="2.5" stroke-linejoin="round"/><rect class="fill" x="28" y="4" width="12" height="16" rx="3.5"/></g></g></svg>`;

// A code block with a title bar and a Copy button, like the one in the app.
export const code = (text, title = "") => `<div class="code">
<div class="code-bar"><span>${esc(title)}</span><button type="button" class="copy" data-copy aria-label="Copy${title ? ` ${esc(title)}` : ""}">${icon("Copy", 15)}<span>Copy</span></button></div>
<pre tabindex="0"><code>${esc(text)}</code></pre></div>`;

// A prompt to paste into an agent: a quote with a Copy button.
export const prompt = (text) => `<div class="prompt"><span class="prompt-icon">${icon("MessageSquareText", 18)}</span><p>${esc(text)}</p><button type="button" class="copy" data-copy aria-label="Copy prompt">${icon("Copy", 15)}<span>Copy</span></button></div>`;

// A screenshot in light and dark; the page shows the one that matches its theme.
export const shot = (root, name, alt, cls = "", eager = false) => `<figure class="shot ${cls}">
<img class="lt" src="${root}assets/shots/${name}-light.webp" alt="${esc(alt)}" width="1440" height="900" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
<img class="dk" src="${root}assets/shots/${name}-dark.webp" alt="${esc(alt)}" width="1440" height="900" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
</figure>`;

// Tabs: [{ label, body }]. Works without JavaScript as a plain list of sections.
let tabCount = 0;
export const tabs = (items, label = "Options") => {
  const id = `t${++tabCount}`;
  return `<div class="tabs" data-tabs>
<div class="tablist" role="tablist" aria-label="${esc(label)}">${items.map((item, i) =>
    `<button type="button" role="tab" id="${id}-${i}" aria-controls="${id}-p${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${item.label}</button>`).join("")}</div>
${items.map((item, i) => `<div class="tabpanel" role="tabpanel" id="${id}-p${i}" aria-labelledby="${id}-${i}"${i ? " hidden" : ""}>${item.body}</div>`).join("\n")}
</div>`;
};

export const kbd = (...keys) => keys.map((k) => `<kbd>${esc(k)}</kbd>`).join(" ");
export const callout = (tone, title, body) => `<div class="callout ${tone}"><span class="callout-icon">${icon(tone === "warn" ? "TriangleAlert" : tone === "good" ? "ShieldCheck" : "Lightbulb", 18)}</span><div><strong>${title}</strong>${body ? `<p>${body}</p>` : ""}</div></div>`;
export const linkCards = (root, items) => `<div class="link-cards">${items.map(([href, title, text, ic, color]) =>
  `<a class="link-card" href="${root}${href}"><span class="tile ${color}">${icon(ic)}</span><strong>${title}</strong><p>${text}</p></a>`).join("")}</div>`;

// Every agent Fruit Draw has a setup for, plus the general case.
export const AGENTS = ["Claude Code", "Codex", "Cursor", "Gemini CLI", "OpenCode", "VS Code", "Claude Desktop"];

// Fruit Draw site: copy buttons, tabs, theme, docs menu, search and "On this page".
const root = document.documentElement.dataset.root || "./";

// Copy buttons copy the text of their code block or prompt.
for (const button of document.querySelectorAll("[data-copy]")) {
  button.addEventListener("click", async () => {
    const box = button.closest(".code, .prompt");
    const text = box.querySelector("pre, p").textContent;
    try { await navigator.clipboard.writeText(text); } catch { return; }
    const label = button.querySelector("span");
    button.classList.add("done");
    label.textContent = "Copied";
    setTimeout(() => { button.classList.remove("done"); label.textContent = "Copy"; }, 1600);
  });
}

// Tabs, with arrow keys.
for (const tabs of document.querySelectorAll("[data-tabs]")) {
  const list = [...tabs.querySelectorAll(":scope > .tablist [role=tab]")];
  const select = (tab) => {
    for (const t of list) {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    }
  };
  list.forEach((tab, i) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const next = list[(i + step + list.length) % list.length];
      select(next);
      next.focus();
    });
  });
}

// Light or dark, remembered.
document.querySelector("[data-theme-toggle]")?.addEventListener("click", () => {
  const html = document.documentElement;
  const dark = html.dataset.theme ? html.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  html.dataset.theme = dark ? "light" : "dark";
  try { localStorage.setItem("fdraw-theme", html.dataset.theme); } catch {}
});

// Docs menu on small screens.
const menu = document.querySelector("[data-menu]");
const side = document.getElementById("side");
if (menu && side) {
  const set = (open) => { side.classList.toggle("open", open); menu.setAttribute("aria-expanded", open); };
  const isOpen = () => side.classList.contains("open");
  menu.addEventListener("click", () => set(!isOpen()));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) { set(false); menu.focus(); } });
  document.addEventListener("click", (e) => isOpen() && !e.target.closest("#side, [data-menu]") && set(false));
  // Moving on with Tab, or widening the window, closes it too.
  document.addEventListener("focusin", (e) => isOpen() && !e.target.closest("#side, .top") && set(false));
  matchMedia("(max-width: 860px)").addEventListener("change", () => set(false));
  side.addEventListener("click", (e) => e.target.closest("a") && set(false));
  // Bring the current page into view inside the menu only, never moving the page itself.
  const here = side.querySelector("[aria-current]");
  if (here) {
    const [box, item] = [side.getBoundingClientRect(), here.getBoundingClientRect()];
    if (item.bottom > Math.min(box.bottom, innerHeight)) side.scrollTop += item.top - box.top - side.clientHeight / 2;
  }
}

// "On this page": highlight the section being read.
const toc = [...document.querySelectorAll(".toc a")];
if (toc.length) {
  const heads = toc.map((a) => document.getElementById(a.hash.slice(1)));
  const update = () => {
    let current = 0;
    heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top < 140) current = i; });
    // The last sections may be too short to reach the top.
    if (scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2) current = heads.length - 1;
    toc.forEach((a, i) => (i === current ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
  };
  update();
  addEventListener("scroll", update, { passive: true });
}

// Search over every page and section.
const dialog = document.querySelector("dialog.search");
if (dialog) {
  const input = dialog.querySelector("input");
  const results = dialog.querySelector(".results");
  let index = null;
  let active = 0;
  const open = async () => {
    dialog.showModal();
    input.select();
    if (!index) index = await fetch(`${root}search.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (index) render();
    else results.innerHTML = '<p class="empty">Search could not load. Check your connection and try again.</p>';
  };
  const score = (page, words) => {
    const title = page.title.toLowerCase();
    const text = page.text.toLowerCase();
    let s = 0;
    for (const w of words) {
      if (title.includes(w)) s += 10;
      else if (page.sections.some((x) => x.text.toLowerCase().includes(w))) s += 5;
      else if (text.includes(w)) s += 1;
      else return 0;
    }
    return s;
  };
  const render = () => {
    const q = input.value.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    let hits = [];
    if (!index) return;
    if (!words.length) hits = index.filter((p) => p.path.startsWith("docs/")).slice(0, 8).map((p) => ({ href: p.path, title: p.title, sub: p.group }));
    else {
      for (const page of index) {
        const s = score(page, words);
        if (!s) continue;
        hits.push({ s, href: page.path, title: page.title, sub: page.group || "Fruit Draw" });
        for (const sec of page.sections) {
          if (words.every((w) => sec.text.toLowerCase().includes(w))) hits.push({ s: s + 3, href: `${page.path}#${sec.id}`, title: sec.text, sub: page.title });
        }
      }
      hits.sort((a, b) => b.s - a.s);
      hits = hits.slice(0, 12);
    }
    active = 0;
    results.scrollTop = 0;
    results.innerHTML = hits.length
      ? hits.map((h, i) => `<a role="option" id="hit-${i}" tabindex="-1" href="${root}${h.href}" aria-selected="${i === 0}">${h.title.replace(/</g, "&lt;")}<small>${h.sub}</small></a>`).join("")
      : `<p class="empty">Nothing found for “${q.replace(/</g, "&lt;")}”.</p>`;
    point();
  };
  // Tells screen readers which result is highlighted.
  const point = () => (results.querySelector("a") ? input.setAttribute("aria-activedescendant", `hit-${active}`) : input.removeAttribute("aria-activedescendant"));
  const move = (step) => {
    const links = [...results.querySelectorAll("a")];
    if (!links.length) return;
    links[active].setAttribute("aria-selected", "false");
    active = (active + step + links.length) % links.length;
    links[active].setAttribute("aria-selected", "true");
    links[active].scrollIntoView({ block: "nearest" });
    point();
  };
  input.addEventListener("input", render);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    // A search field uses Escape to clear itself first; one press should close.
    if (e.key === "Escape") { e.preventDefault(); dialog.close(); }
    if (e.key === "Enter") { e.preventDefault(); results.querySelectorAll("a")[active]?.click(); }
  });
  results.addEventListener("click", (e) => e.target.closest("a") && dialog.close());
  dialog.addEventListener("click", (e) => e.target === dialog && dialog.close());
  const hint = document.querySelector("[data-search] kbd");
  if (hint && !/mac|iphone|ipad/i.test(navigator.platform)) hint.dataset.keys = "Ctrl K";
  document.querySelector("[data-search]")?.addEventListener("click", open);
  addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dialog.open ? dialog.close() : open(); }
    if (e.key === "/" && !dialog.open && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); open(); }
  });
}

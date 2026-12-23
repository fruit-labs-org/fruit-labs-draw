// Reads ../CHANGELOG.md, the single source for the changelog page and /changelog.json.
// Headings: "## 1.0.0 - 2026-12-11", "## Website 2026-12-23" or "## Unreleased". One line per change.
import { readFileSync } from "node:fs";

const text = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");

export const entries = text.split(/^## /m).slice(1).map((block) => {
  const [head, ...lines] = block.trim().split("\n");
  const match = head.match(/^(\S+?)(?:(?: - | )(\d{4}-\d{2}-\d{2}))?$/);
  if (!match) throw new Error(`CHANGELOG.md: cannot read the heading "${head}"`);
  const stray = lines.find((line) => line.trim() && !line.startsWith("- "));
  if (stray) throw new Error(`CHANGELOG.md: expected "- ..." but found "${stray}"`);
  return { version: match[1], date: match[2] ?? null, source: lines.filter(Boolean).map((line) => line.slice(2).trim()) };
});

export const changelog = (version) => ({
  product: "Fruit Draw",
  version,
  updated: entries.map((e) => e.date).filter(Boolean).sort().pop(),
  entries: entries.map((e) => ({ version: e.version, date: e.date, changes: e.source.map((c) => c.replaceAll("`", "")) })),
});

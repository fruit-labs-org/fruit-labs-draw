# Fruit Draw

Fruit Draw by Fruit Labs ("Sketch ideas. Build diagrams."): offline whiteboard desktop app with an MCP link so coding agents can read, draw and ask questions.
Drawing engine: `@excalidraw/excalidraw@0.18.0-02fbf77` (MIT). UI: `@fruit-labs/design@0.6.0`, DM Sans, lucide icons. Electron + Vite + React + TS.

## Commands
- `npm start` — build and open the app
- `npm run smoke` — build, then end-to-end + real MCP client test in a hidden window (screenshots in /tmp/fruit-draw-smoke)
- `npm run dist` — macOS dmg (do not run until the user asks)

## Layout
- `src/App.tsx` floating UI around the editor; `src/ui/` toolbar, customize drawer, MCP guide
- `src/agent.ts` compact board language; `src/files.ts` `.fruitdraw` open/save; `src/scene.ts` autosave (IndexedDB)
- `electron/main.cjs` window + network block; `electron/bridge.cjs` local socket; `electron/mcp.cjs` MCP server (no dependencies)

## Rules
- Everything works inside the app, fully offline. No network requests, no cloud, no premium features.
- Ships later to Windows, macOS and Linux: keep code cross-platform. Build installers or publish a release only when the user asks (first release: v1.0.0).
- No old editor branding visible in the UI. `THIRD-PARTY-NOTICES.txt` must stay in the bundle (MIT requires it).

## Gotchas
- The editor's own toolbar/menus are hidden with CSS, not removed; undo/zoom click its hidden buttons. Re-check after upgrading the engine.
- `.exc-region-center-left` needs an explicit width or the style panel collapses off screen.
- `vite.config.mjs` renames the engine's brand strings.
- Hidden-window tests only: a visible test window picks up the user's typing.
- `src/scene.ts` stores each board as `scene:<id>` plus a `boards` index. `electron/agents.cjs` edits agent settings only on click.
- Only the font-subsetting worker is allowed `unsafe-eval` (CSP in `electron/main.cjs`).
- Brand kit and rules: `brand/` (Tangerine #FF5A36). Packaging icons: `build/`.
- The IndexedDB name stays "offline-draw" so existing drawings load. Older `.fdraw` and `.fboard` files still open; agents may still ask for format `fdraw`.
- Website: `website/` (`npm run site` -> `website/out`), static, no framework. `build.mjs` = layout, sidebar, "On this page", search.json; `lib.mjs` = helpers (lucide icons rendered at build); `pages/home.mjs`, `pages/docs.mjs` (doc groups), `content.mjs` = download page + page order. Styles: `assets/site.css` on top of Fruit Design `tokens.css`.
- Site screenshots: `npm run site:shots` (`scripts/shots.cjs`, hidden window, throwaway data, real MCP client) writes `website/assets/shots/<name>-light|dark.webp`; local paths are swapped for example paths. Re-run after UI changes.
- Download file names must match `artifactName` in package.json.
- Anything a person can do in the app should be possible over MCP; add it to `src/agent.ts` or `src/requests.ts` and describe it in `electron/mcp.cjs` and the site docs.
- `message your agent` was removed at the user's request; do not add it back.

# Project memory
_Last updated: 2026-12-23 by Claude_

## Current goal
Fruit Draw v1 (in fruit-labs-org/apps/fruit-labs-draw): offline whiteboard + MCP, macOS first, Windows and Linux later.

## In progress
- [ ] Microsoft Store (Windows): app reserved (Store ID 9MTCZG3Q8XPN, publisher "Fruit Labs"). `appx` config, `build/appx/` tiles and `.github/workflows/store.yml` added locally, uncommitted and never built. Needs commit + push (ask), run workflow, upload packages, fill listing, test MCP on a real Windows PC.
- v1.0.0 is public and https://draw.fruitlabs.online is live (2026-12-11).

- 2026-12-11 Windows test of the appx (Chrome Remote Desktop, loose registration; unzip must URL-decode `%20` names): opens, draws, persists, MCP pipe works. BROKEN: setup path to `mcp.cjs` is under virtualised AppData (really in `%LOCALAPPDATA%\Packages\FruitLabs.FruitDraw_v5qs7dx9e7rcy\LocalCache\Roaming`). Fix: when `process.windowsStore`, write it under the home folder and use an appExecutionAlias as the command (exe under WindowsApps is not launchable from outside; verify). Do not submit before this.

## Next steps
1. Test the Intel Mac, Windows and Linux installers on real machines.
2. Later: Apple signing/notarising and a Windows certificate.
3. Site changes: `npm run site`, then `wrangler deploy` in `website/` (ask first).

## Decisions
- 2026-12-11: Windows signing goes through the Microsoft Store (free, shows "Fruit Labs"), not SignPath (would show SignPath Foundation); the SignPath form is not to be submitted.
- 2026-12-11: Free and open source, MIT + TRADEMARK.md like Fruit Design. Release workflow is manual-only so it does not overwrite locally built installers.
- 2026-12-11: File extension is `.fruitdraw` (user: nothing that sounds like the old engine). `.fdraw`/`.fboard` still open; MCP export accepts `fdraw` as an alias.
- 2026-12-11: Site claim is "any AI agent that supports MCP" (not "every agent"), because agents without MCP can't connect.
- 2026-12-11: Build on the MIT editor package instead of rewriting, for identical features and fonts.
- 2026-12-11: Agent link is a private local socket (no network port), off until the user enables it.
- 2026-12-11: Canvas keeps the hand-drawn fonts; DM Sans is the interface font.

## Open questions / blockers
- Packaged Mac arm64 app: MCP draw/read verified 2026-12-11.
- Font picker still lists the engine's own font names.

## Log
- 2026-12-23: Website fix pass (phone menus, search, layout, build-from-source command). App fixes in src/ (arrow styling, pending question on delete, Connect text) are committed but need an app release (1.0.1). Still open for it: double-clicking a .fruitdraw file on Windows/Linux ignores the file (main.cjs never reads process.argv); no single-instance lock, so a second copy takes over the agent socket. Added `/changelog/` and `/changelog.json`, both built from CHANGELOG.md. Commit 65aab33, pushed and deployed (Worker version 5d8a8ebf), checked live.
- 2026-12-11: Analysed excalidraw.com in Safari; built app, redesign and MCP; 32/32 smoke checks pass.
- 2026-12-11: Round 2: multiple boards, save as, PDF + Mermaid export, colour picker, zoom and overlap fixes, one-click agent setup, shape library removed; 47/47 pass.
- 2026-12-11: Rebranded from "Fruit Board" using the user's brand kit; moved into fruit-labs-org/apps.
- 2026-12-11: Agents got boards/export/full styling/app settings; website in `website/`; 6-platform build config. 63/63 pass.
- 2026-12-11: Website redesign: Fruit Design look (glass header, colour blocks, scribble decoration), homepage around "any AI agent that supports MCP", 17 docs pages in 5 groups, search (⌘K), On this page, prev/next, light/dark, mobile menu; 20 agent-drawn screenshots. File extension renamed to `.fruitdraw`; smoke 63/63 pass.

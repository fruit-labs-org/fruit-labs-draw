# Project memory
_Last updated: 2026-12-11 by Claude_

## Current goal
Fruit Draw v1 (in fruit-labs-org/apps/fruit-labs-draw): offline whiteboard + MCP, macOS first, Windows and Linux later.

## In progress
- [ ] v1.0.0 open source release: public repo fruit-labs-org/fruit-labs-draw (account ms-vishwanath), installers built on the Mac and uploaded to the GitHub release. Website links to them but is not deployed.

## Next steps
1. When asked: deploy `website/out` to draw.fruitlabs.online.
2. Test the Windows and Linux installers on real machines.
3. Later: Apple signing/notarising and a Windows certificate (installers are unsigned; Mac is ad-hoc signed).
4. Untested by hand: Open/Save dialogs, one-click connect for Claude Code and Codex.

## Decisions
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
- 2026-12-11: Analysed excalidraw.com in Safari; built app, redesign and MCP; 32/32 smoke checks pass.
- 2026-12-11: Round 2: multiple boards, save as, PDF + Mermaid export, colour picker, zoom and overlap fixes, one-click agent setup, shape library removed; 47/47 pass.
- 2026-12-11: Rebranded from "Fruit Board" using the user's brand kit; moved into fruit-labs-org/apps.
- 2026-12-11: Agents got boards/export/full styling/app settings; website in `website/`; 6-platform build config. 63/63 pass.
- 2026-12-11: Website redesign: Fruit Design look (glass header, colour blocks, scribble decoration), homepage around "any AI agent that supports MCP", 17 docs pages in 5 groups, search (⌘K), On this page, prev/next, light/dark, mobile menu; 20 agent-drawn screenshots. File extension renamed to `.fruitdraw`; smoke 63/63 pass.

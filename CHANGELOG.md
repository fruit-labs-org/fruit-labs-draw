# Changelog

Newest first. App releases are on the [releases page](https://github.com/fruit-labs-org/fruit-labs-draw/releases). "Website" entries are changes to draw.fruitlabs.online, not app versions.

## 1.0.1 - 2026-12-23

- Windows and Linux: opening a `.fruitdraw` file from the file manager now opens that drawing. Before, the app started without it.
- Linux: installing the `.deb` package now links `.fruitdraw` files to Fruit Draw.
- Opening the app again brings the open window forward, with the drawing you picked. Before, a second copy could not open your boards and cut off a connected agent.
- Windows and Linux: tips show Ctrl and Shift, not the Mac symbols.
- Agents: `set all arrow=round` no longer fails when the board also has shapes that are not arrows.
- Agents: a question on the board now gets an answer straight away when a delete request takes its place, instead of leaving the agent waiting.
- The Connect panel now says the link stays on "this computer", not "this Mac".

## Website 2026-12-23

- Added this changelog, as a page and as `/changelog.json`.
- Phones and small tablets now have a menu on every page, with Docs, Connect an agent, Download, Changelog and GitHub.
- The docs menu closes when you tap outside it, tab past it or widen the window, and its links can no longer take keyboard focus while it is closed.
- On phones, the docs menu now stays below the header and scrolls to its last link.
- Fixed the squashed Download button in the header on phones, and squashed icons in the docs notes.
- The homepage picture cards no longer run off the right edge on laptops and tablets.
- Made small labels and the "Get it" button easier to read.
- Search now covers the full text of long pages, works better with screen readers, and shows Ctrl K on Windows and Linux.
- "On this page" now marks the last section when you reach the end of a page.
- Tabs and the docs menu now show all their content when JavaScript is off.
- Fixed the icons used when the site is added to a home screen.
- Fixed the `git clone` command on the Build from source page. It had a placeholder instead of the address.
- The board language page now says which items the `arrow` setting works on.
- Corrected the homepage: the boards list opens and deletes boards; it does not copy or rename them.

## Website 2026-12-11

- Launched draw.fruitlabs.online with downloads for macOS, Windows and Linux, the docs and search.

## 1.0.0 - 2026-12-11

- First release: a free, open source, offline whiteboard for macOS, Windows and Linux, on x64 and ARM64.
- Any AI agent that supports MCP can read your boards, draw on them, export them and ask you questions.
- The installers are not signed, so your computer warns you the first time. The Windows and Linux builds had not been tested on real machines at release.

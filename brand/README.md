# Fruit Draw logo pack

**Fruit Draw** by Fruit Labs. *Sketch ideas. Build diagrams.*

The logo is a pen caught drawing a scribble. It shows the tool and the sketch it makes, the first step before a diagram.

## Colours

| Name      | Hex       | Use                                         |
|-----------|-----------|---------------------------------------------|
| Tangerine | `#FF5A36` | The one accent: symbol, app icon background |
| Ink       | `#1A1613` | Wordmark on light, one-colour mark          |
| Cream     | `#FFF6EE` | Light backgrounds, wordmark on dark         |
| Dark tile | `#2A231F` | Dark app icon background                    |

The wordmark is set in **Nunito ExtraBold (800)** with −2% tracking and is already converted to outlines, so you don't need the font. Nunito is free under the SIL Open Font License if you want to use it for headings.

## What's inside

```
svg/                    master vector files (start here)
  symbol-tangerine.svg  symbol alone, in colour
  symbol-ink.svg        symbol in one colour, dark
  symbol-white.svg      symbol in one colour, white (for dark or coloured backgrounds)
  app-icon.svg          rounded tile, white mark on Tangerine
  app-icon-dark.svg     rounded tile, Tangerine mark on dark
  app-icon-small.svg    thicker version drawn for 16–32 px (use it for favicons)
  app-icon-dark-small.svg
  app-icon-square.svg   square tile, no corners (for platforms that round icons themselves)
  app-icon-macos.svg    macOS Big Sur+ grid: 824 px body on a 1024 px canvas
  maskable.svg          full-bleed tile with safe-zone padding (Android/PWA)
  lockup-light.svg      symbol + wordmark, for light backgrounds
  lockup-dark.svg       symbol + wordmark, for dark backgrounds
  lockup-mono-ink.svg   one-colour lockup, dark
  lockup-mono-white.svg one-colour lockup, white
  wordmark-ink.svg      "Fruit Draw" alone, Ink
  wordmark-cream.svg    "Fruit Draw" alone, Cream

png/
  app-icon/             16, 24, 32, 48, 64, 128, 256, 512, 1024 px
  app-icon-dark/        same sizes
  symbol-tangerine/     32–1024 px, transparent
  symbol-ink/           32–1024 px, transparent
  symbol-white/         32–1024 px, transparent
  lockup/               every lockup at @1x (64 px tall), @2x and @4x

web/                    drop these in your site's public root
  favicon.ico           16, 32, 48 px
  favicon.svg
  favicon-16x16.png, favicon-32x32.png, favicon-48x48.png
  apple-touch-icon.png  180 px, square (iOS rounds it)
  android-chrome-192x192.png, android-chrome-512x512.png
  maskable-icon-512x512.png
  site.webmanifest
  head-snippet.html     the <head> tags to paste

desktop/
  macos/FruitDraw.icns            app icon for macOS
  macos/FruitDraw.iconset/        source PNGs (rebuild with: iconutil -c icns FruitDraw.iconset)
  windows/FruitDraw.ico           16, 24, 32, 48, 64, 128, 256 px
  linux/hicolor/<size>/apps/fruit-draw.png   16–512 px, plus scalable/fruit-draw.svg
```

Icons at 32 px and smaller use the small-size drawing, with a thicker scribble and a larger mark. That keeps the pen and scribble readable in a browser tab or taskbar.

## Using it

**Website (draw.fruitlabs.online).** Copy everything in `web/` into your public folder, then paste `web/head-snippet.html` into your `<head>`. For the header logo, use `svg/lockup-light.svg` (or `lockup-dark.svg` on dark pages).

**Electron.** Set `icon` to `desktop/macos/FruitDraw.icns` on macOS, `desktop/windows/FruitDraw.ico` on Windows and `png/app-icon/app-icon-512.png` on Linux. With electron-builder, put those files in `build/` as `icon.icns`, `icon.ico` and `icon.png`.

**Tauri.** Point `bundle.icon` at `desktop/macos/FruitDraw.icns`, `desktop/windows/FruitDraw.ico` and the PNGs in `png/app-icon/` (32, 128, 256), or run `tauri icon png/app-icon/app-icon-1024.png`.

**Linux packages.** Copy `desktop/linux/hicolor/` into `/usr/share/icons/hicolor/` and use `Icon=fruit-draw` in your `.desktop` file.

**README badge or docs.** Use `png/app-icon/app-icon-128.png`, or `svg/app-icon.svg` if it renders SVG.

## Rules

- **Clear space:** leave at least the width of the pen tip all round the symbol. Around the lockup, leave half the symbol's height.
- **Minimum size:** symbol 16 px (use the small version), lockup 24 px tall.
- **Backgrounds:** Tangerine symbol on Cream, white or Ink. On Tangerine or photos, use the white symbol.
- **Don't** recolour the symbol in two colours, outline it, add shadows or gradients, rotate the pen, or retype the wordmark in another font.

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Show our product name in the editor's translated dialog text.
const rebrand = {
  name: "rebrand-locales",
  transform(code, id) {
    // The English fallback strings are also inlined outside the locale files.
    if (/@excalidraw\/excalidraw\/dist\/\w+\/[\w-]+\.js/.test(id) && !id.includes("/locales/")) {
      const next = code
        .replaceAll("Mermaid to Excalidraw", "Mermaid to Fruit Draw")
        .replaceAll("to Excalidraw elements", "to Fruit Draw elements");
      return next === code ? null : { code: next, map: null };
    }
    if (/@excalidraw\/excalidraw\/dist\/\w+\/locales\//.test(id)) {
      return { code: code.replace(/(?<![A-Za-z])Excalidraw(?![A-Za-z])\+?/g, "Fruit Draw"), map: null };
    }
  },
};

export default defineConfig({
  base: "./",
  plugins: [rebrand, react()],
  // The preload helper touches `document`, which breaks the font-subsetting worker.
  build: {
    target: "esnext", chunkSizeWarningLimit: 4000, modulePreload: false,
    // The font worker must not share a file with code that needs the DOM.
    rollupOptions: { output: { manualChunks: (id) => (/subset-shared\.chunk|chunk-SRAX5OIU/.test(id) ? "subset-shared" : undefined) } },
  },
  worker: { format: "es" },
});

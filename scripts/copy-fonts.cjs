// Ship the editor's fonts with the app so nothing is fetched from a CDN.
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
fs.cpSync(
  path.join(root, "node_modules/@excalidraw/excalidraw/dist/prod/fonts"),
  path.join(root, "public/fonts"),
  { recursive: true },
);

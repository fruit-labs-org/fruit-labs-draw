// How an agent starts the MCP server. The script is copied to a folder that never
// moves, because an app bundle (and an AppImage's mount point) is not a stable path.
const { app } = require("electron");
const fs = require("fs");
const path = require("path");

module.exports = () => {
  const script = path.join(app.getPath("userData"), "mcp.cjs");
  fs.mkdirSync(path.dirname(script), { recursive: true });
  fs.writeFileSync(script, fs.readFileSync(path.join(__dirname, "mcp.cjs")));
  return { command: process.env.APPIMAGE || process.execPath, script, platform: process.platform };
};

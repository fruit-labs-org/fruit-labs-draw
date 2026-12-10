// One-click setup: adds this app's MCP server to a coding agent, only when asked.
const { ipcMain } = require("electron");
const { execFile } = require("child_process");
const fs = require("fs/promises");
const os = require("os");
const path = require("path");

const HOME = process.env.FRUIT_DRAW_HOME || os.homedir(); // overridden in tests
const NAME = "fruit-draw";
const ENV = { ELECTRON_RUN_AS_NODE: "1" };
const launcher = require("./launcher.cjs");
const server = () => {
  const { command, script } = launcher();
  return { command, args: [script], env: ENV };
};

const desktopDir = {
  darwin: "Library/Application Support/Claude",
  win32: "AppData/Roaming/Claude",
}[process.platform] || ".config/Claude";

// Agents configured through a JSON file.
const FILES = {
  cursor: { name: "Cursor", file: ".cursor/mcp.json", key: "mcpServers", value: server },
  gemini: { name: "Gemini CLI", file: ".gemini/settings.json", key: "mcpServers", value: server },
  opencode: {
    name: "OpenCode", file: ".config/opencode/opencode.json", key: "mcp",
    value: () => ({ type: "local", command: [server().command, ...server().args], environment: ENV, enabled: true }),
  },
  "claude-desktop": { name: "Claude Desktop", file: `${desktopDir}/claude_desktop_config.json`, key: "mcpServers", value: server },
};
// Agents configured through their own command line tool.
const TOOLS = {
  claude: {
    name: "Claude Code", config: ".claude.json",
    add: ["mcp", "add", "-s", "user", NAME, "-e", "ELECTRON_RUN_AS_NODE=1", "--"],
    drop: ["mcp", "remove", "-s", "user", NAME],
  },
  codex: {
    name: "Codex", config: ".codex/config.toml",
    add: ["mcp", "add", NAME, "--env", "ELECTRON_RUN_AS_NODE=1", "--"],
    drop: ["mcp", "remove", NAME],
  },
};

// A login shell finds tools that an app started from the Dock cannot see.
const run = (command, args) =>
  new Promise((resolve) => {
    const [file, argv] = process.platform === "win32"
      ? ["cmd.exe", ["/c", command, ...args]]
      : [process.env.SHELL || "/bin/sh", ["-ilc", '"$0" "$@"', command, ...args]];
    execFile(file, argv, { timeout: 30000, env: { ...process.env, HOME } }, (error, stdout, stderr) =>
      resolve({ ok: !error, output: `${stdout}${stderr}`.trim() }));
  });

const read = (file) => fs.readFile(path.join(HOME, file), "utf8").catch(() => null);
const exists = (file) => fs.access(path.join(HOME, file)).then(() => true, () => false);

const targets = async () => {
  const fromFiles = await Promise.all(Object.entries(FILES).map(async ([id, agent]) => ({
    id, name: agent.name,
    found: await exists(path.dirname(agent.file)),
    connected: (await read(agent.file))?.includes(`"${NAME}"`) ?? false,
  })));
  const fromTools = await Promise.all(Object.entries(TOOLS).map(async ([id, agent]) => ({
    id, name: agent.name,
    found: await exists(agent.config),
    connected: (await read(agent.config))?.includes(NAME) ?? false,
  })));
  return [...fromTools, ...fromFiles];
};

const editFile = async ({ name, file, key, value }) => {
  const target = path.join(HOME, file);
  const text = await read(file);
  let config = {};
  if (text?.trim()) {
    try {
      config = JSON.parse(text);
    } catch {
      // Comments or a typo: never rewrite a file we cannot read exactly.
      return { ok: false, message: `${name}'s settings file could not be read safely. Use Manual setup.` };
    }
    await fs.writeFile(`${target}.fruitdraw-backup`, text, { mode: 0o600 });
  }
  config[key] = { ...config[key], [NAME]: value() };
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(`${target}.tmp`, JSON.stringify(config, null, 2) + "\n", { mode: 0o600 });
  await fs.rename(`${target}.tmp`, target);
  return { ok: true, message: `Connected. Restart ${name} to use the board.` };
};

const useTool = async (id, { name, add, drop }) => {
  await run(id, drop); // replaces an older entry; fails harmlessly if there is none
  const { command, script } = launcher();
  const { ok, output } = await run(id, [...add, command, script]);
  return ok
    ? { ok, message: `Connected. Restart ${name} to use the board.` }
    : { ok, message: `Could not run ${id}: ${output.slice(-200) || "not found"}. Use Manual setup.` };
};

exports.setup = () => {
  ipcMain.handle("agent:targets", targets);
  ipcMain.handle("agent:connect", async (_event, id) => {
    try {
      if (Object.hasOwn(FILES, id)) return await editFile(FILES[id]);
      if (Object.hasOwn(TOOLS, id)) return await useTool(id, TOOLS[id]);
      return { ok: false, message: "Unknown agent." };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  });
};

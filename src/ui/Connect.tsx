import { Banner, Button, CodeBlock, Modal, SegmentedControl, Switch } from "@fruit-labs/design";
import { useCallback, useEffect, useState } from "react";
import type { AgentInfo, AgentTarget } from "../global";

const guides = ({ command, script, platform }: AgentInfo) => {
  // Windows terminals need double quotes; the others, single.
  const shell = (value: string) =>
    platform === "win32" ? `"${value}"` : `'${value.replaceAll("'", `'\\''`)}'`;
  const env = { ELECTRON_RUN_AS_NODE: "1" };
  const server = { command, args: [script], env };
  const json = (value: unknown) => JSON.stringify(value, null, 2);
  return [
    { name: "Claude Code", where: "Run in a terminal, then restart Claude Code.",
      code: `claude mcp add -s user fruit-draw -e ELECTRON_RUN_AS_NODE=1 -- ${shell(command)} ${shell(script)}` },
    { name: "Codex", where: "Run in a terminal. To let questions wait longer, set tool_timeout_sec = 300 for this server in ~/.codex/config.toml.",
      code: `codex mcp add fruit-draw --env ELECTRON_RUN_AS_NODE=1 -- ${shell(command)} ${shell(script)}` },
    { name: "Cursor", where: "Add to ~/.cursor/mcp.json", code: json({ mcpServers: { "fruit-draw": server } }) },
    { name: "Gemini CLI", where: "Run in a terminal.",
      code: `gemini mcp add -s user -e ELECTRON_RUN_AS_NODE=1 fruit-draw ${shell(command)} ${shell(script)}` },
    { name: "OpenCode", where: "Add to ~/.config/opencode/opencode.json",
      code: json({ mcp: { "fruit-draw": { type: "local", command: [command, script], environment: env, enabled: true } } }) },
    { name: "VS Code", where: "Add to .vscode/mcp.json in your project",
      code: json({ servers: { "fruit-draw": { type: "stdio", ...server } } }) },
    { name: "Claude Desktop", where: "Settings → Developer → Edit Config, then restart.",
      code: json({ mcpServers: { "fruit-draw": server } }) },
    { name: "Any MCP client", where: "Use a local (stdio) server with these values.", code: json(server) },
  ];
};

// For agents we do not know: the agent can set itself up from this.
const selfSetup = ({ command, script }: AgentInfo) =>
  `Connect yourself to my Fruit Draw app. Add a local (stdio) MCP server named "fruit-draw" to your own MCP configuration, keeping every existing server:
command: ${JSON.stringify(command)}
args: [${JSON.stringify(script)}]
env: {"ELECTRON_RUN_AS_NODE": "1"}
Then tell me to restart you.`;

function Automatic({ info, onConnected }: { info: AgentInfo; onConnected: () => void }) {
  const [targets, setTargets] = useState<AgentTarget[]>([]);
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const refresh = useCallback(() => window.desktop?.agentTargets().then(setTargets), []);
  useEffect(() => void refresh(), [refresh]);

  const connect = async (id: string) => {
    setBusy(id);
    const next = await window.desktop!.connectAgent(id);
    setResult(next);
    setBusy("");
    if (next.ok) onConnected();
    refresh();
  };

  return (
    <>
      <h3>One click</h3>
      {targets.length === 0 && <p className="fb-note">Looking for agents on this computer…</p>}
      {targets.map((target) => (
        <div className="fb-tool-row" key={target.id}>
          <span>{target.name}{!target.found && <em> · not found</em>}</span>
          <Button size="sm" variant={target.connected ? "gray" : "tinted"} loading={busy === target.id}
            disabled={!target.found || busy !== ""} onClick={() => connect(target.id)}>
            {target.connected ? "Reconnect" : "Connect"}
          </Button>
        </div>
      ))}
      {result && <Banner tone={result.ok ? "success" : "warning"}>{result.message}</Banner>}
      <h3>Or let your AI set it up</h3>
      <p>Paste this into any coding agent.</p>
      <CodeBlock code={selfSetup(info)} title="Setup prompt" />
    </>
  );
}

type Props = { open: boolean; onClose: () => void; info: AgentInfo | null; onToggle: (on: boolean) => void };

export function Connect({ open, onClose, info, onToggle }: Props) {
  const [picked, setPicked] = useState(0);
  const [mode, setMode] = useState("auto");
  const list = info ? guides(info) : [];
  const guide = list[picked];
  return (
    <Modal open={open} onClose={onClose} size="lg" title="Connect your coding agents (MCP)"
      description="Your agent can read this board, draw on it, and ask you questions.">
      {!info ? (
        <Banner tone="warning">Agent connections work in the desktop app only.</Banner>
      ) : (
        <div className="fb-stack">
          <Switch showLabel label="Allow agents to use this board" checked={info.enabled} onChange={onToggle} />
          <SegmentedControl label="Setup" value={mode} onChange={setMode}
            options={[{ value: "auto", label: "Automatic" }, { value: "manual", label: "Manual" }]} />
          {mode === "auto" ? (
            <Automatic info={info} onConnected={() => onToggle(true)} />
          ) : (
            <>
          <h3>1. Pick your agent</h3>
          <div className="fb-row">
            {list.map((item, index) => (
              <button key={item.name} className="fb-chip" aria-pressed={index === picked} onClick={() => setPicked(index)}>
                {item.name}
              </button>
            ))}
          </div>
          <h3>2. Connect it</h3>
          <p>{guide.where}</p>
          <CodeBlock code={guide.code} title={guide.name} />
            </>
          )}
          <h3>Then try it</h3>
          <CodeBlock code="Read my Fruit Draw, then sketch the architecture of this project on it." title="Prompt" />
          <p className="fb-note">
            The link between agent and board stays on this computer. What an agent reads from the board
            is sent to that agent's own AI provider, like anything else you give it.
          </p>
        </div>
      )}
    </Modal>
  );
}

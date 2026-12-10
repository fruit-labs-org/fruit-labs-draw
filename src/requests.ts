// What a connected agent can ask for.
import { exportScene, serializeAsJSON } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { describe, drawOps, readBoard } from "./agent";
import { APP_NAME } from "./brand";
import { toMermaid } from "./export";
import { loadScene, type Board, type Boards } from "./scene";

export type Host = {
  boards: () => Boards;
  api: () => Promise<ExcalidrawImperativeAPI>;
  open: (board: Board) => Promise<ExcalidrawImperativeAPI>;
  create: (name?: string) => Promise<void>;
  rename: (id: string, name: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  importFile: (name: string, contents: string) => Promise<void>;
  confirm: (question: string) => Promise<boolean>;
  setTheme: (theme: "light" | "dark" | "system") => void;
  setToolbar: (place: "left" | "right" | "top" | "bottom" | "hidden") => void;
  setLanguage: (code: string) => void;
};

const findBoard = (boards: Boards, ref: unknown) => {
  if (!ref) return boards.list.find((board) => board.id === boards.current)!;
  const wanted = String(ref).toLowerCase();
  const matches = boards.list.filter((b) => b.id.startsWith(wanted) || b.name.toLowerCase() === wanted);
  if (matches.length === 1) return matches[0];
  throw new Error(matches.length ? `several boards are called "${ref}"; use the id` : `no board "${ref}"`);
};

const list = (boards: Boards) =>
  boards.list.map((b) => `${b.id.slice(0, 6)} ${JSON.stringify(b.name)}${b.id === boards.current ? " open" : ""}`).join("\n");

const readFile = (path: string) => window.desktop!.readFile(path);

// A board's content, whether or not it is the one on screen.
const content = async (host: Host, board: Board) => {
  if (board.id === host.boards().current) {
    const api = await host.api();
    return { elements: api.getSceneElements(), appState: api.getAppState(), files: api.getFiles() };
  }
  const scene = await loadScene(board);
  return { elements: (scene.elements ?? []) as any[], appState: (scene.appState ?? {}) as any, files: (scene.files ?? {}) as any };
};

const exportBoard = async (host: Host, board: Board, format: string) => {
  if (format === "fdraw") format = "fruitdraw";
  const data = await content(host, board);
  const name = `${(board.name || "board").replace(/[\\/:*?"<>|]/g, "-")}.${format === "mermaid" ? "mmd" : format}`;
  if (!data.elements.length) throw new Error("that board is empty");
  const desktop = window.desktop!;
  if (format === "mermaid") {
    const text = toMermaid(data.elements as any);
    if (!text) throw new Error("Mermaid needs boxes or text");
    return `${await desktop.writeExport(name, text)}\n${text}`;
  }
  if (format === "fruitdraw") {
    const json = JSON.parse(serializeAsJSON(data.elements, data.appState, data.files, "local"));
    return desktop.writeExport(name, JSON.stringify({ ...json, type: "fruitdraw", source: APP_NAME }));
  }
  if (format === "png") {
    const blob = await exportScene({ type: "png", data });
    return desktop.writeExport(name, new Uint8Array(await blob.arrayBuffer()));
  }
  if (format === "svg" || format === "pdf") {
    const svg = await exportScene({ type: "svg", data });
    if (format === "svg") return desktop.writeExport(name, svg.outerHTML);
    return desktop.writePdf(name, svg.outerHTML, Number(svg.getAttribute("width")), Number(svg.getAttribute("height")));
  }
  throw new Error("format must be pdf, png, svg, mermaid or fruitdraw");
};

export const handle = async (host: Host, method: string, params: Record<string, any>): Promise<string> => {
  const boards = host.boards();
  if (method === "boards") {
    const action = params.action || "list";
    if (action === "new") await host.create(params.name ? String(params.name) : undefined);
    else if (action === "open") await host.open(findBoard(boards, params.board));
    else if (action === "rename") {
      if (!params.name) throw new Error("rename needs a name");
      await host.rename(findBoard(boards, params.board).id, String(params.name));
    } else if (action === "delete") {
      if (!params.board) throw new Error("delete needs the board");
      const board = findBoard(boards, params.board);
      if (!(await host.confirm(`Your agent wants to delete the board "${board.name}". This cannot be undone.`))) {
        return "The user said no.";
      }
      await host.remove(board.id);
    } else if (action === "import") {
      const path = String(params.path ?? "");
      const file = await readFile(path);
      await host.importFile(path.split(/[\\/]/).pop()!, file.text);
    } else if (action !== "list") {
      throw new Error("action must be list, new, open, rename, delete or import");
    }
    return list(host.boards());
  }
  if (method === "read") {
    const board = findBoard(boards, params.board);
    if (board.id === boards.current) return readBoard(await host.api());
    return describe((await content(host, board)).elements);
  }
  if (method === "draw") {
    const board = findBoard(boards, params.board);
    // Drawing happens on screen, so the user sees it.
    const api = board.id === boards.current ? await host.api() : await host.open(board);
    return drawOps(api, String(params.ops ?? ""), readFile);
  }
  if (method === "export") return exportBoard(host, findBoard(boards, params.board), String(params.format));
  if (method === "view") {
    const api = await host.api();
    const state: Record<string, unknown> = {};
    if (["light", "dark", "system"].includes(params.theme)) host.setTheme(params.theme);
    if (["left", "right", "top", "bottom", "hidden"].includes(params.toolbar)) host.setToolbar(params.toolbar);
    if (params.language) host.setLanguage(String(params.language));
    if (typeof params.grid === "boolean") state.gridModeEnabled = params.grid;
    if (typeof params.snap === "boolean") state.objectsSnapModeEnabled = params.snap;
    if (typeof params.focus === "boolean") state.zenModeEnabled = params.focus;
    if (/^#[0-9a-f]{6}$/i.test(params.background ?? "")) state.viewBackgroundColor = params.background;
    if (params.zoom) state.zoom = { value: Math.min(30, Math.max(0.1, params.zoom / 100)) };
    if (Object.keys(state).length) api.updateScene({ appState: state as never });
    if (params.tool) api.setActiveTool({ type: String(params.tool) } as never);
    if (params.fit && api.getSceneElements().length) api.setViewport({ target: api.getSceneElements() as any });
    return "ok";
  }
  throw new Error(`unknown request ${method}`);
};

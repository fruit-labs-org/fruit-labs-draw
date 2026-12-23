import { Button, IconButton, Menu, Tooltip } from "@fruit-labs/design";
import {
  CaptureUpdateAction, CommandPalette, Excalidraw, MainMenu, newElementWith,
} from "@excalidraw/excalidraw";
import type { AppState, ExcalidrawImperativeAPI, ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types";
import {
  Bot, CircleHelp, Download, FilePlus2, FolderOpen, LayoutGrid, PanelLeftOpen, Redo2, Save, SaveAll, Search,
  SlidersHorizontal, Undo2, Workflow, ZoomIn, ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { handle, type Host } from "./requests";
import logo from "./assets/symbol.svg";
import { APP_NAME } from "./brand";
import { exportMermaid, exportPdf } from "./export";
import { parseFile, pickFile, rememberFile, saveFile } from "./files";
import { keys } from "./keys";
import type { AgentInfo } from "./global";
import { useStored, type Dock as DockSide } from "./prefs";
import {
  deleteScene, flushScene, loadBoards, loadScene, newBoard, queueSave, saveBoards, writeScene,
  type Board, type Boards as BoardList,
} from "./scene";
import { Boards } from "./ui/Boards";
import { applyColor } from "./ui/Colors";
import { Connect } from "./ui/Connect";
import { Dock } from "./ui/Dock";
import { Settings } from "./ui/Settings";
import { DEFAULT_OFF, DEFAULT_ORDER, type ToolId } from "./ui/tools";

type ThemePref = "light" | "dark" | "system";
type Question = { question: string; options: string[]; answer: (text: string) => void };

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

// What the floating bars need to know about the editor.
const pickView = (s: AppState) => ({
  tool: s.activeTool.type as string,
  locked: s.activeTool.locked,
  zoom: Math.round(s.zoom.value * 100),
  grid: s.gridModeEnabled,
  snap: s.objectsSnapModeEnabled,
  zen: s.zenModeEnabled,
  background: s.viewBackgroundColor,
  name: s.name ?? "",
  stroke: s.currentItemStrokeColor,
  fill: s.currentItemBackgroundColor,
});

export default function App() {
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null);
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null);
  const boardsRef = useRef<BoardList | null>(null);
  const [themePref, setThemePref] = useStored<ThemePref>("fb-theme", "light");
  const [systemDark, setSystemDark] = useState(darkQuery.matches);
  const [lang, setLang] = useStored("fb-lang", "en");
  const [dock, setDock] = useStored<DockSide>("fb-dock", "left");
  const [order, setOrder] = useStored<ToolId[]>("fb-order", DEFAULT_ORDER);
  const [off, setOff] = useStored<ToolId[]>("fb-off-2", DEFAULT_OFF);
  const [hidden, setHidden] = useStored("fb-hidden", false);
  const [view, setView] = useState(() => ({
    tool: "selection", locked: false, zoom: 100, grid: false, snap: false, zen: false,
    background: "#ffffff", name: "", stroke: "#1e1e1e", fill: "transparent",
  }));
  const [panel, setPanel] = useState<"settings" | "connect" | null>(null);
  const [agent, setAgent] = useState<AgentInfo | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [reply, setReply] = useState("");
  const [boards, setBoards] = useState<BoardList | null>(null);
  const [session, setSession] = useState<{ id: string; data: ExcalidrawInitialDataState } | null>(null);
  const [showBoards, setShowBoards] = useState(false);
  // Changes from a board we have already left must not be saved over another one.
  const activeId = useRef("");

  const show = useCallback(async (list: BoardList, board: Board) => {
    if (activeId.current === board.id) {
      setShowBoards(false);
      return;
    }
    activeId.current = "";
    await flushScene();
    const data = await loadScene(board);
    const next = { ...list, current: board.id };
    await saveBoards(next);
    activeId.current = board.id;
    apiRef.current = null;
    boardsRef.current = next;
    setApi(null);
    setBoards(next);
    setSession({ id: board.id, data });
    setShowBoards(false);
  }, []);

  useEffect(() => {
    loadBoards()
      .then((list) => show(list, list.list.find((board) => board.id === list.current) ?? list.list[0]))
      .catch((error) => console.error("could not open your boards", error));
  }, [show]);

  const createBoard = async (name?: string) => {
    if (!boards) return;
    const board = newBoard(name);
    await show({ ...boards, list: [...boards.list, board] }, board);
  };

  const openDrawing = async (name: string, contents: string, handle?: unknown) => {
    if (!boards) return;
    try {
      const scene = await parseFile(contents);
      const board = newBoard(name.replace(/\.[a-z]+$/i, ""));
      await writeScene(board.id, scene.elements as never, scene.appState, scene.files);
      rememberFile(board.id, handle);
      await show({ ...boards, list: [...boards.list, board] }, board);
    } catch (error) {
      console.error(error);
      api?.setToast({ message: `Could not open ${name}` });
    }
  };
  const open = () =>
    pickFile().then((file) => file && openDrawing(file.name, file.contents, file.handle))
      .catch(() => api?.setToast({ message: "That file could not be opened" }));

  const deleteBoard = async (id: string) => {
    if (!boards) return;
    const board = boards.list.find((item) => item.id === id)!;
    if (!window.confirm(`Delete "${board.name || "Untitled"}"? This cannot be undone.`)) return;
    const rest = boards.list.filter((item) => item.id !== id);
    const list = rest.length ? rest : [newBoard()];
    if (id === boards.current) {
      await show({ current: list[0].id, list }, list[0]);
      setShowBoards(true);
    } else {
      setBoards({ ...boards, list });
      await saveBoards({ ...boards, list });
    }
    await deleteScene(id);
  };

  const rename = (name: string) => {
    patch({ name });
    if (!boards) return;
    const next = { ...boards, list: boards.list.map((board) => (board.id === boards.current ? { ...board, name } : board)) };
    setBoards(next);
    saveBoards(next);
  };

  // Zoom keeps the middle of the screen where it is.
  const zoomTo = (value: number) => {
    if (!api) return;
    const state = api.getAppState();
    const next = Math.min(30, Math.max(0.1, value));
    const shift = (size: number) => size / 2 / next - size / 2 / state.zoom.value;
    api.updateScene({
      appState: { zoom: { value: next as never }, scrollX: state.scrollX + shift(state.width), scrollY: state.scrollY + shift(state.height) },
    });
  };
  const zoomBy = (factor: number) => api && zoomTo(api.getAppState().zoom.value * factor);

  const theme = themePref === "system" ? (systemDark ? "dark" : "light") : themePref;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const onScheme = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    darkQuery.addEventListener("change", onScheme);
    window.addEventListener("beforeunload", flushScene);
    window.desktop?.agentInfo().then(setAgent);
    return () => {
      darkQuery.removeEventListener("change", onScheme);
      window.removeEventListener("beforeunload", flushScene);
    };
  }, []);

  const shortcuts = useRef({ open: () => {}, create: () => {}, drop: (_name: string, _contents: string) => {} });
  shortcuts.current = { open, create: () => createBoard(), drop: openDrawing };

  // Our own file shortcuts and toolbar toggle, ahead of the editor's.
  useEffect(() => {
    if (!api) return;
    const onKey = (event: KeyboardEvent) => {
      // Help has its focusable links hidden, so Escape would not reach it.
      if (event.key === "Escape" && api.getAppState().openDialog?.name === "help") {
        api.updateScene({ appState: { openDialog: null } });
        return;
      }
      if (!event.metaKey && !event.ctrlKey) return;
      const key = event.key.toLowerCase();
      const run =
        key === "o" && !event.shiftKey ? () => shortcuts.current.open()
        : key === "n" ? () => shortcuts.current.create()
        : key === "s" ? () => saveFile(api, activeId.current, event.shiftKey)
        : key === "\\" ? () => setHidden((value) => !value)
        : null;
      if (!run) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      run();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [api, setHidden]);

  // Drawings opened from Finder, Explorer or a Linux file manager.
  useEffect(() => {
    if (!api) return;
    return window.desktop?.onOpenFile((name, contents) => shortcuts.current.drop(name, contents));
  }, [api]);

  // Requests from connected agents. They read the latest state through refs.
  useEffect(() => void (apiRef.current = api), [api]);
  useEffect(() => void (boards && (boardsRef.current = boards)), [boards]);

  // The editor of the board that is open now, once it has finished loading.
  const readyApi = async () => {
    for (let waited = 0; waited < 8000; waited += 50) {
      const current = apiRef.current;
      if (current && !current.getAppState().isLoading) return current;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error("the board is still loading");
  };
  const openBoard = async (board: Board) => {
    if (activeId.current === board.id) return readyApi();
    apiRef.current = null;
    await show(boardsRef.current!, board);
    return readyApi();
  };

  const host = useRef<Host>(null!);
  host.current = {
    boards: () => boardsRef.current!,
    api: readyApi,
    open: openBoard,
    create: async (name) => {
      const board = newBoard(name);
      const list = boardsRef.current!;
      boardsRef.current = { ...list, list: [...list.list, board] };
      await openBoard(board);
      boardsRef.current = { current: board.id, list: boardsRef.current.list };
    },
    rename: async (id, name) => {
      const list = boardsRef.current!;
      const next = { ...list, list: list.list.map((b) => (b.id === id ? { ...b, name } : b)) };
      boardsRef.current = next;
      setBoards(next);
      await saveBoards(next);
      if (id === next.current) (await readyApi()).updateScene({ appState: { name } });
    },
    remove: async (id) => {
      const list = boardsRef.current!;
      const rest = list.list.filter((b) => b.id !== id);
      const next = { current: list.current, list: rest.length ? rest : [newBoard()] };
      boardsRef.current = next;
      if (id === list.current) await openBoard(next.list[0]);
      else {
        setBoards(next);
        await saveBoards(next);
      }
      boardsRef.current = { ...next, current: id === list.current ? next.list[0].id : list.current };
      await deleteScene(id);
    },
    importFile: async (name, contents) => {
      const scene = await parseFile(contents);
      const board = newBoard(name.replace(/\.[a-z]+$/i, ""));
      await writeScene(board.id, scene.elements as never, scene.appState, scene.files);
      const list = boardsRef.current!;
      boardsRef.current = { ...list, list: [...list.list, board] };
      await openBoard(board);
      boardsRef.current = { current: board.id, list: boardsRef.current.list };
    },
    confirm: (text) =>
      new Promise((resolve) =>
        setQuestion((current) => {
          current?.answer("(replaced by a newer question)");
          return { question: text, options: ["Delete", "Keep"], answer: (reply) => resolve(reply === "Delete") };
        })),
    setTheme: setThemePref,
    setToolbar: (place) => {
      setHidden(place === "hidden");
      if (place !== "hidden") setDock(place);
    },
    setLanguage: setLang,
  };

  useEffect(() => {
    const desktop = window.desktop;
    if (!desktop) return;
    let queue = Promise.resolve();
    return desktop.onAgentRequest(({ id, method, params }) => {
      if (method === "ask") {
        setReply("");
        setQuestion((current) => {
          current?.answer("(replaced by a newer question)");
          return {
            question: String(params.question ?? ""),
            options: Array.isArray(params.options) ? params.options.map(String).slice(0, 6) : [],
            answer: (text) => desktop.agentReply(id, { text }),
          };
        });
        return;
      }
      // One at a time, so two requests never fight over which board is open.
      queue = queue.then(async () => {
        try {
          const text = await handle(host.current, method, params);
          desktop.agentReply(id, { text });
        } catch (error) {
          desktop.agentReply(id, { error: (error as Error).message });
        }
      });
    });
  }, []);

  const onChange = useCallback<NonNullable<React.ComponentProps<typeof Excalidraw>["onChange"]>>(
    (elements, appState, files) => {
      if (session && activeId.current === session.id) queueSave(session.id, elements, appState, files);
      const next = pickView(appState);
      setView((current) =>
        (Object.keys(next) as (keyof typeof next)[]).every((key) => current[key] === next[key]) ? current : next);
    },
    [session],
  );

  const patch = (state: Record<string, unknown>) => api?.updateScene({ appState: state as never });
  const dialog = (openDialog: AppState["openDialog"]) => patch({ openDialog });
  // The editor's own buttons are hidden but still do the work.
  const press = (testId: string) => document.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)?.click();
  const answer = (text: string) => {
    question?.answer(text);
    setQuestion(null);
    setReply("");
  };
  const action = (label: string, icon: React.ReactNode, onClick: () => void, shortcut?: string, placement: "top" | "bottom" = "bottom") => (
    <Tooltip content={label} shortcut={shortcut && keys(shortcut)} placement={placement}>
      <IconButton size="md" variant="plain" label={label} icon={icon} onClick={onClick} />
    </Tooltip>
  );

  return (
    <div className={`fd-root fb-app fb-app--${hidden ? "none" : dock}`}>
      {session && <Excalidraw
        key={session.id}
        onExcalidrawAPI={setApi}
        initialData={session.data}
        onChange={onChange}
        theme={theme}
        langCode={lang}
        aiEnabled={false}
        validateEmbeddable={false}
        handleKeyboardGlobally
        autoFocus
        UIOptions={{ canvasActions: { loadScene: false, saveToActiveFile: false } }}
      >
        <MainMenu>
          <MainMenu.DefaultItems.ClearCanvas />
        </MainMenu>
        <CommandPalette />
      </Excalidraw>}

      {!view.zen && (
        <>
          <header className="fb-float fb-title">
            <img className="fb-logo" src={logo} alt="" />
            <strong>{APP_NAME}</strong>
            <input className="fb-name" aria-label="Board name" value={view.name} placeholder="Untitled"
              onChange={(event) => rename(event.target.value)} />
          </header>
          <div className="fb-float fb-actions">
            {action("New board", <FilePlus2 size={18} />, () => createBoard(), "⌘N")}
            {action("Your boards", <LayoutGrid size={18} />, () => setShowBoards(true))}
            {action("Open file", <FolderOpen size={18} />, open, "⌘O")}
            {action("Save to file", <Save size={18} />, () => api && saveFile(api, activeId.current), "⌘S")}
            {action("Save as (another copy)", <SaveAll size={18} />, () => api && saveFile(api, activeId.current, true), "⌘⇧S")}
            <Menu align="end" label="Export"
              trigger={<IconButton size="md" variant="plain" label="Export" icon={<Download size={18} />} />}
              items={[
                { label: "Image (PNG or SVG)…", onSelect: () => dialog({ name: "imageExport" }) },
                { label: "PDF…", onSelect: () => api && exportPdf(api) },
                { label: "Mermaid file…", onSelect: () => api && exportMermaid(api) },
                { label: "Copy as Mermaid", onSelect: () => api && exportMermaid(api, true) },
              ]} />
            <span className="fb-sep" />
            {action("Diagram from text", <Workflow size={18} />, () => dialog({ name: "ttd", tab: "mermaid" }))}
            {action("Commands", <Search size={18} />, () => dialog({ name: "commandPalette" }), "⌘/")}
            {action("Shortcuts", <CircleHelp size={18} />, () => dialog({ name: "help" }), "?")}
            {action("Customize", <SlidersHorizontal size={18} />, () => setPanel("settings"))}
            <Button size="sm" variant={agent?.enabled ? "tinted" : "filled"} icon={<Bot size={16} />}
              onClick={() => setPanel("connect")}>
              {agent?.enabled ? "MCP on" : "MCP"}
            </Button>
          </div>
          <div className="fb-float fb-zoom">
            {action("Undo", <Undo2 size={16} />, () => press("button-undo"), "⌘Z", "top")}
            {action("Redo", <Redo2 size={16} />, () => press("button-redo"), "⌘⇧Z", "top")}
            <span className="fb-sep" />
            {action("Zoom out", <ZoomOut size={16} />, () => zoomBy(1 / 1.2), "⌘−", "top")}
            <button className="fb-zoom-value" aria-label="Reset zoom" onClick={() => zoomTo(1)}>{view.zoom}%</button>
            {action("Zoom in", <ZoomIn size={16} />, () => zoomBy(1.2), "⌘+", "top")}
          </div>
          {hidden ? (
            <button className="fb-float fb-restore" onClick={() => setHidden(false)}>
              <PanelLeftOpen size={16} /> Tools <kbd>{keys("⌘\\")}</kbd>
            </button>
          ) : (
            <Dock side={dock} order={order} off={off} active={view.tool} locked={view.locked}
              onPick={(type) => api?.setActiveTool({ type, locked: view.locked } as never)}
              onLock={() => api?.setActiveTool({ type: view.tool, locked: !view.locked } as never)}
              onHide={() => setHidden(true)} stroke={view.stroke} background={view.fill}
              onColor={(target, color, commit) => api && applyColor(api, target, color, commit)} />
          )}
        </>
      )}

      {question && (
        <form className="fb-float fb-ask" onSubmit={(event) => { event.preventDefault(); if (reply.trim()) answer(reply.trim()); }}>
          <span className="fb-ask-who"><Bot size={14} /> Your agent asks</span>
          <p>{question.question}</p>
          <div className="fb-row">
            {question.options.map((option) => (
              <Button key={option} size="sm" variant="tinted" onClick={() => answer(option)}>{option}</Button>
            ))}
          </div>
          <div className="fb-row">
            <input className="fb-input" value={reply} placeholder="Type a reply…" onChange={(event) => setReply(event.target.value)} />
            <Button size="sm" type="submit">Send</Button>
            <Button size="sm" variant="plain" onClick={() => answer("(user dismissed the question)")}>Skip</Button>
          </div>
        </form>
      )}

      {boards && (
        <Boards open={showBoards} boards={boards} onClose={() => setShowBoards(false)} onNew={() => createBoard()}
          onPick={(id) => show(boards, boards.list.find((board) => board.id === id)!)} onDelete={deleteBoard} />
      )}
      <Settings open={panel === "settings"} onClose={() => setPanel(null)}
        dock={dock} setDock={(side) => { setDock(side); setHidden(false); }}
        theme={themePref} setTheme={setThemePref} lang={lang} setLang={setLang}
        order={order} setOrder={setOrder} off={off} setOff={setOff}
        onClear={() => { if (window.confirm("Clear everything on this board?")) { api?.updateScene({ elements: api.getSceneElementsIncludingDeleted().map((element) => newElementWith(element, { isDeleted: true })), captureUpdate: CaptureUpdateAction.IMMEDIATELY }); setPanel(null); } }}
        grid={view.grid} snap={view.snap} zen={view.zen} background={view.background} patch={patch} />
      <Connect open={panel === "connect"} onClose={() => setPanel(null)} info={agent}
        onToggle={(on) => window.desktop?.setAgentAccess(on).then(setAgent)} />
    </div>
  );
}

// Boards live in IndexedDB; every change is autosaved to the board it was made on.
import { restoreAppState, restoreElements, serializeAsJSON } from "@excalidraw/excalidraw";
import type { AppState, BinaryFiles, ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types";
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types";
import { load, remove, save } from "./storage";

// View and tool settings that serializeAsJSON drops but should survive a restart.
const VIEW_KEYS = [
  "scrollX", "scrollY", "zoom", "name", "zenModeEnabled", "objectsSnapModeEnabled",
  "currentItemStrokeColor", "currentItemBackgroundColor", "currentItemFillStyle",
  "currentItemStrokeWidthKey", "currentItemStrokeStyle", "currentItemRoughness",
  "currentItemOpacity", "currentItemFontFamily", "currentItemFontSize",
  "currentItemTextAlign", "currentItemRoundness", "currentItemArrowType",
  "currentItemStartArrowhead", "currentItemEndArrowhead",
] as const;

type Stored = { scene: string; view: Record<string, unknown> };
export type Board = { id: string; name: string; updated: number };
export type Boards = { current: string; list: Board[] };

export const newBoard = (name = "Untitled"): Board => ({ id: crypto.randomUUID(), name, updated: Date.now() });
export const saveBoards = (boards: Boards) => save("boards", boards);

export const loadBoards = async (): Promise<Boards> => {
  const stored = await load<Boards>("boards");
  if (stored?.list.length) return stored;
  // Version 1.0 kept a single drawing under "scene": it becomes the first board.
  const old = await load<Stored>("scene");
  const board = newBoard((old?.view.name as string) || "My board");
  if (old) await save(`scene:${board.id}`, old);
  const boards = { current: board.id, list: [board] };
  await saveBoards(boards);
  return boards;
};

export const loadScene = async (board: Board): Promise<ExcalidrawInitialDataState> => {
  const stored = await load<Stored>(`scene:${board.id}`);
  if (!stored) return { appState: { name: board.name } };
  const data = JSON.parse(stored.scene);
  return {
    elements: restoreElements(data.elements, null),
    files: data.files,
    appState: { ...restoreAppState(data.appState, null), ...stored.view, name: board.name },
  };
};

export const deleteScene = (id: string) => remove(`scene:${id}`);

const toStored = (
  elements: readonly OrderedExcalidrawElement[], appState: Partial<AppState>, files: BinaryFiles,
): Stored => ({
  scene: serializeAsJSON(elements, appState, files, "local"),
  view: Object.fromEntries(VIEW_KEYS.filter((key) => key in appState).map((key) => [key, appState[key as keyof AppState]])),
});

export const writeScene = (
  id: string, elements: readonly OrderedExcalidrawElement[], appState: Partial<AppState>, files: BinaryFiles,
) => save(`scene:${id}`, toStored(elements, appState, files));

let pending: (() => Promise<void>) | null = null;
let timer = 0;

export const flushScene = async () => {
  window.clearTimeout(timer);
  timer = 0;
  const run = pending;
  pending = null;
  await run?.().catch((error) => console.error("autosave failed", error));
};

export const queueSave = (
  id: string, elements: readonly OrderedExcalidrawElement[], appState: AppState, files: BinaryFiles,
) => {
  pending = () => writeScene(id, elements, appState, files);
  // Not restarted on each change, or a busy board would never get saved.
  if (!timer) timer = window.setTimeout(flushScene, 300);
};

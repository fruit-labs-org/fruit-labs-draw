import { loadFromBlob, serializeAsJSON } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { APP_NAME, FILE_EXT, OLD_EXTS } from "./brand";

// The file each board was opened from or last saved to.
const handles = new Map<string, any>();

const types = [{ description: `${APP_NAME} drawing`, accept: { "application/json": [`.${FILE_EXT}`] } }];
const cancelled = (error: unknown) => (error as Error).name === "AbortError";

export const parseFile = async (contents: string) => {
  const data = JSON.parse(contents);
  data.type = "excalidraw"; // the engine's own marker
  return loadFromBlob(new Blob([JSON.stringify(data)]), null, null);
};

export const pickFile = async () => {
  try {
    const [handle] = await (window as any).showOpenFilePicker({
      types: [{ description: "Drawings", accept: { "application/json": [`.${FILE_EXT}`, ...OLD_EXTS, ".excalidraw", ".json"] } }],
    });
    const file = await handle.getFile();
    return { name: file.name as string, contents: (await file.text()) as string, handle };
  } catch (error) {
    if (cancelled(error)) return null;
    throw error;
  }
};

export const rememberFile = (boardId: string, handle: any) => {
  if (handle?.name.endsWith(`.${FILE_EXT}`)) handles.set(boardId, handle);
};

export const saveFile = async (api: ExcalidrawImperativeAPI, boardId: string, saveAs = false) => {
  try {
    let handle = handles.get(boardId);
    if (!handle || saveAs) {
      handle = await (window as any).showSaveFilePicker({
        suggestedName: `${api.getName() || "Untitled"}.${FILE_EXT}`, types,
      });
      handles.set(boardId, handle);
    }
    const data = JSON.parse(serializeAsJSON(api.getSceneElements(), api.getAppState(), api.getFiles(), "local"));
    data.type = "fruitdraw";
    data.source = APP_NAME;
    const writable = await handle.createWritable();
    await writable.write(JSON.stringify(data));
    await writable.close();
    api.setToast({ message: "Saved" });
  } catch (error) {
    if (!cancelled(error)) api.setToast({ message: "Could not save the file" });
  }
};

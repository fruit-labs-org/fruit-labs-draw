import { exportScene } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

type Element = Record<string, any>;

const clean = (text: string) => text.replace(/"/g, "#quot;").replace(/\r?\n/g, "<br/>");

// Boxes and linked text become nodes, bound arrows become links, frames become groups.
export const toMermaid = (elements: readonly Element[]) => {
  const labels = new Map(elements.filter((e) => e.containerId).map((e) => [e.containerId, e.originalText ?? e.text]));
  const linked = new Set(elements.flatMap((e) => [e.startBinding?.elementId, e.endBinding?.elementId]));
  const shapes = elements.filter((e) =>
    ["rectangle", "ellipse", "diamond", "stickynote"].includes(e.type) ||
    (e.type === "text" && !e.containerId) || (e.type === "image" && linked.has(e.id)));
  if (!shapes.length) return null;
  const ids = new Map(shapes.map((e, index) => [e.id, `n${index + 1}`]));
  const node = (e: Element) => {
    const text = `"${clean((e.type === "text" ? e.originalText ?? e.text : labels.get(e.id)) || " ")}"`;
    const body = e.type === "diamond" ? `{${text}}` : e.type === "ellipse" ? `((${text}))` : `[${text}]`;
    return `${ids.get(e.id)}${body}`;
  };
  const spread = (axis: "x" | "y") =>
    Math.max(...shapes.map((e) => e[axis])) - Math.min(...shapes.map((e) => e[axis]));
  const lines = [`flowchart ${spread("x") >= spread("y") ? "LR" : "TD"}`];
  const frames = elements.filter((e) => e.type === "frame");
  frames.forEach((frame, index) => {
    lines.push(`  subgraph g${index + 1}["${clean(frame.name || "Frame")}"]`);
    shapes.filter((e) => e.frameId === frame.id).forEach((e) => lines.push(`    ${node(e)}`));
    lines.push("  end");
  });
  shapes.filter((e) => !frames.some((f) => f.id === e.frameId)).forEach((e) => lines.push(`  ${node(e)}`));
  for (const e of elements) {
    const from = ids.get(e.startBinding?.elementId);
    const to = ids.get(e.endBinding?.elementId);
    if (!from || !to) continue;
    const text = labels.get(e.id);
    const head = e.type === "arrow" && e.endArrowhead ? "-->" : "---";
    lines.push(`  ${from} ${head}${text ? `|"${clean(text)}"|` : ""} ${to}`);
  }
  return lines.join("\n") + "\n";
};

const fileName = (api: ExcalidrawImperativeAPI) => (api.getName() || "board").replace(/[\\/:*?"<>|]/g, "-");
const nothing = (api: ExcalidrawImperativeAPI) => api.setToast({ message: "Draw something first" });

export const exportMermaid = async (api: ExcalidrawImperativeAPI, copy = false) => {
  const text = toMermaid(api.getSceneElements() as readonly Element[]);
  if (!text) return api.setToast({ message: "Mermaid needs boxes or text on the board" });
  if (copy) {
    await navigator.clipboard.writeText(text);
    return api.setToast({ message: "Mermaid copied" });
  }
  if (await window.desktop?.saveExport(`${fileName(api)}.mmd`, text)) api.setToast({ message: "Mermaid saved" });
};

export const exportPdf = async (api: ExcalidrawImperativeAPI) => {
  const elements = api.getSceneElements();
  if (!elements.length) return nothing(api);
  try {
    const svg = await exportScene({
      type: "svg",
      data: { elements, appState: api.getAppState(), files: api.getFiles() },
    });
    const saved = await window.desktop?.savePdf(`${fileName(api)}.pdf`, svg.outerHTML,
      Number(svg.getAttribute("width")), Number(svg.getAttribute("height")));
    if (saved) api.setToast({ message: "PDF saved" });
  } catch (error) {
    console.error(error);
    api.setToast({ message: "Could not make the PDF" });
  }
};

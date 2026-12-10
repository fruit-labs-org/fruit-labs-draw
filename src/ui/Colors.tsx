import { CaptureUpdateAction, newElementWith } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { useState } from "react";

export type ColorTarget = "stroke" | "background";

const COMMON = [
  "#1e1e1e", "#495057", "#868e96", "#ffffff", "#e03131", "#c2255c", "#9c36b5", "#6741d9",
  "#1971c2", "#0c8599", "#099268", "#2f9e44", "#e8590c", "#f08c00", "#846358",
];
const SOFT = [
  "#e9ecef", "#ced4da", "#f8f9fa", "#ffffff", "#ffc9c9", "#fcc2d7", "#eebefa", "#d0bfff",
  "#a5d8ff", "#99e9f2", "#96f2d7", "#b2f2bb", "#ffd8a8", "#ffec99", "#eaddd7",
];
const HEX = /^#[0-9a-f]{6}$/i;

// Applies to the selection and to whatever is drawn next.
export const applyColor = (api: ExcalidrawImperativeAPI, target: ColorTarget, color: string, commit = true) => {
  const selected = api.getAppState().selectedElementIds;
  const key = target === "stroke" ? "strokeColor" : "backgroundColor";
  const elements = api.getSceneElementsIncludingDeleted().map((element: any) => {
    const chosen = selected[element.id] || (target === "stroke" && selected[element.containerId]);
    const applies = chosen && (target === "stroke" || element.type !== "text");
    return applies ? newElementWith(element, { [key]: color } as never) : element;
  });
  api.updateScene({
    elements,
    appState: { [target === "stroke" ? "currentItemStrokeColor" : "currentItemBackgroundColor"]: color } as never,
    captureUpdate: commit ? CaptureUpdateAction.IMMEDIATELY : CaptureUpdateAction.EVENTUALLY,
  });
};

type Props = { target: ColorTarget; value: string; onChange: (color: string, commit: boolean) => void };

export function ColorPanel({ target, value, onChange }: Props) {
  const [typed, setTyped] = useState<string | null>(null);
  const solid = HEX.test(value) ? value : "#000000";
  const swatches = target === "stroke" ? COMMON : ["transparent", ...SOFT];
  return (
    <div className="fb-float fb-colors" role="dialog" aria-label={`${target} colour`}>
      <strong>{target === "stroke" ? "Stroke" : "Background"}</strong>
      <div className="fb-swatches">
        {swatches.map((color) => (
          <button key={color} className={`fb-swatch${color === "transparent" ? " fb-clear" : ""}`}
            style={{ backgroundColor: color }} title={color} aria-label={color}
            aria-pressed={value.toLowerCase() === color} onClick={() => onChange(color, true)} />
        ))}
      </div>
      <label className="fb-spectrum">
        <input type="color" value={solid} onChange={(event) => onChange(event.target.value, false)}
          onBlur={(event) => onChange(event.target.value, true)} />
        <span>Any colour (16 million)</span>
      </label>
      <input className="fb-input" aria-label="Hex colour" spellCheck={false} value={typed ?? value}
        onChange={(event) => {
          const next = event.target.value.trim();
          const hex = next.startsWith("#") ? next : `#${next}`;
          setTyped(next);
          if (HEX.test(hex)) onChange(hex.toLowerCase(), true);
        }}
        onBlur={() => setTyped(null)} />
    </div>
  );
}

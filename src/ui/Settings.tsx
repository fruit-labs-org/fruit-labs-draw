import { Drawer, SegmentedControl, Switch, IconButton, Button } from "@fruit-labs/design";
import { languages } from "@excalidraw/excalidraw";
import { ArrowDown, ArrowUp } from "lucide-react";
import type { Dock } from "../prefs";
import { DEFAULT_OFF, DEFAULT_ORDER, TOOLS, type ToolId } from "./tools";

type Props = {
  open: boolean;
  onClose: () => void;
  dock: Dock;
  setDock: (dock: Dock) => void;
  theme: string;
  setTheme: (theme: "light" | "dark" | "system") => void;
  lang: string;
  setLang: (lang: string) => void;
  order: ToolId[];
  setOrder: (order: ToolId[]) => void;
  off: ToolId[];
  setOff: (off: ToolId[]) => void;
  grid: boolean;
  snap: boolean;
  zen: boolean;
  background: string;
  patch: (state: Record<string, unknown>) => void;
  onClear: () => void;
};

const BACKGROUNDS = ["#ffffff", "#f8f9fa", "#f5faff", "#fffce8", "#fdf8f6", "#121212"];

export function Settings(p: Props) {
  const move = (index: number, by: number) => {
    const next = [...p.order];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    p.setOrder(next);
  };
  return (
    <Drawer open={p.open} onClose={p.onClose} title="Customize" width={340}>
      <div className="fb-stack">
        <h3>Toolbar position</h3>
        <SegmentedControl label="Toolbar position" value={p.dock}
          options={[{ value: "left", label: "Left" }, { value: "bottom", label: "Bottom" },
            { value: "top", label: "Top" }, { value: "right", label: "Right" }]}
          onChange={(value) => p.setDock(value as Dock)} />
        <h3>Appearance</h3>
        <SegmentedControl label="Theme" value={p.theme}
          options={[{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }, { value: "system", label: "System" }]}
          onChange={(value) => p.setTheme(value as "light")} />
        <div className="fb-row">
          {BACKGROUNDS.map((color) => (
            <button key={color} className="fb-swatch" style={{ background: color }}
              aria-label={`Canvas colour ${color}`} aria-pressed={p.background === color}
              onClick={() => p.patch({ viewBackgroundColor: color })} />
          ))}
        </div>
        <Switch showLabel label="Grid" checked={p.grid} onChange={(on) => p.patch({ gridModeEnabled: on })} />
        <Switch showLabel label="Snap to objects" checked={p.snap} onChange={(on) => p.patch({ objectsSnapModeEnabled: on })} />
        <Switch showLabel label="Focus mode" checked={p.zen} onChange={(on) => p.patch({ zenModeEnabled: on })} />
        <h3>Language of dialogs</h3>
        <select className="fb-select" value={p.lang} onChange={(event) => p.setLang(event.target.value)} aria-label="Language">
          {languages.map((language) => <option key={language.code} value={language.code}>{language.label}</option>)}
        </select>
        <h3>Tools</h3>
        {p.order.map((id, index) => {
          const tool = TOOLS.find((item) => item.id === id)!;
          return (
            <div className="fb-tool-row" key={id}>
              <tool.Icon size={16} />
              <span>{tool.label}</span>
              <IconButton size="sm" variant="plain" label={`Move ${tool.label} up`} disabled={index === 0}
                icon={<ArrowUp size={14} />} onClick={() => move(index, -1)} />
              <IconButton size="sm" variant="plain" label={`Move ${tool.label} down`} disabled={index === p.order.length - 1}
                icon={<ArrowDown size={14} />} onClick={() => move(index, 1)} />
              <Switch label={`Show ${tool.label}`} checked={!p.off.includes(id)}
                onChange={(on) => p.setOff(on ? p.off.filter((item) => item !== id) : [...p.off, id])} />
            </div>
          );
        })}
        <Button variant="gray" onClick={() => { p.setOrder(DEFAULT_ORDER); p.setOff(DEFAULT_OFF); p.setDock("left"); }}>
          Reset layout
        </Button>
        <Button variant="destructive" onClick={p.onClear}>Clear board</Button>
      </div>
    </Drawer>
  );
}

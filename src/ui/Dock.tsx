import { IconButton, Tooltip } from "@fruit-labs/design";
import { Ellipsis, LockKeyhole, LockKeyholeOpen, PanelLeftClose } from "lucide-react";
import { useEffect, useState } from "react";
import type { Dock as DockSide } from "../prefs";
import { ColorPanel, type ColorTarget } from "./Colors";
import { TOOLS, type ToolId } from "./tools";
import { keys } from "../keys";

type Props = {
  side: DockSide;
  order: ToolId[];
  off: ToolId[];
  active: string;
  locked: boolean;
  onPick: (tool: ToolId) => void;
  onLock: () => void;
  onHide: () => void;
  stroke: string;
  background: string;
  onColor: (target: ColorTarget, color: string, commit: boolean) => void;
};

const STEP = 38; // button plus gap
const FIXED = 5 * STEP + 24; // two colours, lock, more, hide, divider and padding

// How many tools fit without touching the other floating bars.
const useCapacity = (side: DockSide) => {
  const [size, setSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  useEffect(() => {
    const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const vertical = side === "left" || side === "right";
  // Top: clear of the style panel. Bottom: clear of the zoom bar.
  const centred = size.width - 2 * (side === "top" ? 230 : 320);
  const anchored = side === "bottom" && centred < FIXED + 8 * STEP;
  const room = vertical ? size.height - 144 : anchored ? size.width - 340 : centred;
  return { count: Math.max(1, Math.floor((room - FIXED) / STEP)), anchored };
};

export function Dock({ side, order, off, active, locked, onPick, onLock, onHide, stroke, background, onColor }: Props) {
  const [more, setMore] = useState(false);
  const [picking, setPicking] = useState<ColorTarget | null>(null);
  const { count, anchored } = useCapacity(side);
  const tools = order.map((id) => TOOLS.find((tool) => tool.id === id)!).filter(Boolean);
  const enabled = tools.filter((tool) => !off.includes(tool.id));
  const shown = enabled.slice(0, count);
  const rest = [...enabled.slice(count), ...tools.filter((tool) => off.includes(tool.id))];
  const button = ({ id, label, key, Icon }: (typeof TOOLS)[number]) => (
    <Tooltip key={id} content={label} shortcut={key ? keys(key) : undefined}>
      <IconButton
        size="md"
        data-tool={id}
        label={label}
        aria-pressed={active === id}
        variant={active === id ? "filled" : "plain"}
        icon={<Icon size={18} />}
        onClick={() => {
          setMore(false);
          setPicking(null);
          onPick(id);
        }}
      />
    </Tooltip>
  );

  return (
    <nav className={`fb-float fb-dock fb-dock--${side}${anchored ? " fb-dock--anchored" : ""}`} aria-label="Tools">
      {shown.map(button)}
      <span className="fb-sep" />
      {(["stroke", "background"] as const).map((target) => {
        const color = target === "stroke" ? stroke : background;
        return (
          <button key={target} className={`fb-dot fb-dot--${target}${color === "transparent" ? " fb-clear" : ""}`}
            style={target === "stroke" ? { borderColor: color } : { backgroundColor: color }}
            title={target === "stroke" ? "Stroke colour" : "Background colour"}
            aria-label={target === "stroke" ? "Stroke colour" : "Background colour"}
            aria-expanded={picking === target}
            onClick={() => { setMore(false); setPicking(picking === target ? null : target); }} />
        );
      })}
      <IconButton
        size="md" variant={locked ? "tinted" : "plain"} aria-pressed={locked}
        label="Keep tool active (Q)" onClick={onLock}
        icon={locked ? <LockKeyhole size={16} /> : <LockKeyholeOpen size={16} />}
      />
      {rest.length > 0 && (
        <IconButton size="md" label="More tools" aria-expanded={more} icon={<Ellipsis size={18} />}
          variant={more || rest.some((tool) => tool.id === active) ? "tinted" : "plain"}
          onClick={() => { setPicking(null); setMore(!more); }} />
      )}
      <IconButton size="md" variant="plain" label={`Hide toolbar (${keys("⌘\\")})`}
        icon={<PanelLeftClose size={16} />} onClick={onHide} />
      {more && <div className="fb-float fb-more">{rest.map(button)}</div>}
      {picking && <ColorPanel target={picking} value={picking === "stroke" ? stroke : background}
        onChange={(color, commit) => onColor(picking, color, commit)} />}
    </nav>
  );
}

// The compact "board language" agents read and write. One item per line.
import {
  CaptureUpdateAction, convertToExcalidrawElements, newElementWith,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

type Element = ReturnType<ExcalidrawImperativeAPI["getSceneElements"]>[number] & Record<string, any>;

const COLORS: Record<string, [stroke: string, fill: string]> = {
  black: ["#1e1e1e", "#e9ecef"], red: ["#e03131", "#ffc9c9"], green: ["#2f9e44", "#b2f2bb"],
  blue: ["#1971c2", "#a5d8ff"], orange: ["#f08c00", "#ffec99"], purple: ["#6741d9", "#d0bfff"],
};
const NAMES: Record<string, string> = {
  rectangle: "rect", ellipse: "ellipse", diamond: "diamond", arrow: "arrow", line: "line",
  freedraw: "pen", text: "text", stickynote: "note", frame: "frame", image: "image",
};
const FONT_SIZES: Record<string, number> = { S: 16, M: 20, L: 28, XL: 36 };
const HEX = /^#[0-9a-f]{6}$/i;

const quote = (text: string) => JSON.stringify(text);
const colorName = (hex: string) =>
  hex === COLORS.black[0] ? undefined : Object.keys(COLORS).find((name) => COLORS[name][0] === hex) ?? hex;

const shortIds = (elements: readonly Element[]) => {
  const out = new Map<string, string>();
  for (const element of elements) {
    let length = element.id.length <= 12 ? element.id.length : 4;
    while (length < element.id.length &&
      elements.some((other) => other.id !== element.id && other.id.startsWith(element.id.slice(0, length)))) {
      length++;
    }
    out.set(element.id, element.id.slice(0, length));
  }
  return out;
};

const find = (elements: readonly Element[], ref: string) => {
  const exact = elements.find((element) => element.id === ref);
  if (exact) return exact;
  const matches = elements.filter((element) => element.id.startsWith(ref));
  if (matches.length === 1) return matches[0];
  throw new Error(matches.length ? `id "${ref}" is ambiguous` : `no item "${ref}"`);
};

export const describe = (all: readonly any[], selected: Record<string, unknown> = {}) => {
  const elements = (all as Element[]).filter((e) => !e.isDeleted);
  const ids = shortIds(elements);
  const labels = new Map(elements.filter((e) => e.containerId).map((e) => [e.containerId, e.originalText ?? e.text]));
  const lines = elements.filter((e) => !e.containerId).map((e) => {
    const parts = [ids.get(e.id)!, NAMES[e.type] ?? e.type];
    const from = e.startBinding?.elementId;
    const to = e.endBinding?.elementId;
    if (from || to) parts.push(`${ids.get(from) ?? "?"}>${ids.get(to) ?? "?"}`);
    else {
      parts.push(`${Math.round(e.x)},${Math.round(e.y)}`);
      if (e.type !== "text") parts.push(`${Math.round(e.width)}x${Math.round(e.height)}`);
    }
    const text = e.type === "text" ? e.originalText ?? e.text : e.type === "frame" ? e.name : labels.get(e.id);
    if (text) parts.push(quote(text));
    const color = colorName(e.strokeColor);
    if (color) parts.push(color);
    if (e.locked) parts.push("locked");
    if (selected[e.id]) parts.push("*");
    return parts.join(" ");
  });
  return lines.length ? lines.join("\n") : "(empty board)";
};

export const readBoard = (api: ExcalidrawImperativeAPI) =>
  describe(api.getSceneElements(), api.getAppState().selectedElementIds);

// Where the straight line between two boxes leaves the first one.
const edge = (from: any, to: any) => {
  const cx = from.x + from.width / 2, cy = from.y + from.height / 2;
  const dx = to.x + to.width / 2 - cx, dy = to.y + to.height / 2 - cy;
  const scale = 1 / Math.max(Math.abs(dx) / (from.width / 2 + 8), Math.abs(dy) / (from.height / 2 + 8), 1);
  return [cx + dx * scale, cy + dy * scale];
};

const COMMANDS = ["rect", "ellipse", "diamond", "note", "frame", "text", "arrow", "line", "pen", "image",
  "move", "size", "label", "color", "fill", "style", "width", "front", "back", "lock", "unlock",
  "group", "ungroup", "del", "mermaid", "undo", "redo", "clear",
  "set", "duplicate", "forward", "backward", "align", "distribute", "flip"];

// Everything the style panel offers, as key=value.
const FONTS: Record<string, number> = { hand: 5, normal: 6, code: 8 };
const FILLS: Record<string, string> = { hachure: "hachure", cross: "cross-hatch", solid: "solid", zigzag: "zigzag" };
const WIDTHS: Record<string, number> = { thin: 1, medium: 2, bold: 4 };
const SLOPPINESS: Record<string, number> = { architect: 0, artist: 1, cartoonist: 2 };
const HEADS = ["none", "arrow", "bar", "circle", "triangle", "diamond"];
const color = (value: string, index: 0 | 1) => {
  if (value === "none") return "transparent";
  const found = COLORS[value]?.[index] ?? (HEX.test(value) ? value : null);
  if (!found) throw new Error(`colour must be ${Object.keys(COLORS).join("|")}, #rrggbb or none`);
  return found;
};
const pick = <T>(options: Record<string, T>, value: string, key: string) => {
  if (!Object.hasOwn(options, value)) throw new Error(`${key} must be ${Object.keys(options).join("|")}`);
  return options[value];
};

export type ReadFile = (path: string) => Promise<{ dataURL: string; mimeType: string; text: string }>;

// Commands run in order, so a later line can use what an earlier one made.
export const drawOps = async (api: ExcalidrawImperativeAPI, source: string, readFile: ReadFile) => {
  let elements = [...(api.getSceneElementsIncludingDeleted() as readonly Element[])];
  const live = () => elements.filter((e) => !e.isDeleted);
  const get = (ref: string) => find(live(), ref);
  const put = (next: Element[]) => {
    const byId = new Map(next.map((e) => [e.id, e]));
    elements = elements.map((e) => byId.get(e.id) ?? e);
    elements.push(...next.filter((e) => !elements.some((old) => old.id === e.id)));
  };
  const patch = (list: Element[], changes: (e: Element) => Record<string, unknown>) =>
    put(list.map((e) => newElementWith(e as any, changes(e) as never) as Element));
  const withText = (e: Element) => [e, ...live().filter((t) => t.containerId === e.id)];
  const convert = (skeletons: any[]) => convertToExcalidrawElements(skeletons, { regenerateIds: false }) as Element[];
  const unused = (id: string) => {
    const next = id === "_" ? crypto.randomUUID().slice(0, 8) : id;
    if (live().some((e) => e.id === next)) throw new Error(`id "${next}" is already used`);
    return next;
  };
  // Arrows follow the shapes they join.
  const reroute = (moved: Element) => {
    for (const arrow of live().filter((e) => e.startBinding?.elementId === moved.id || e.endBinding?.elementId === moved.id)) {
      if (!arrow.startBinding || !arrow.endBinding) continue;
      const from = get(arrow.startBinding.elementId), to = get(arrow.endBinding.elementId);
      const [x1, y1] = edge(from, to), [x2, y2] = edge(to, from);
      const [dx, dy] = [x2 - x1, y2 - y1];
      patch([arrow], () => ({ x: x1, y: y1, width: Math.abs(dx), height: Math.abs(dy), points: [[0, 0], [dx, dy]] }));
      patch(live().filter((t) => t.containerId === arrow.id), (t) => ({ x: x1 + dx / 2 - t.width / 2, y: y1 + dy / 2 - t.height / 2 }));
    }
  };

  // Text is measured by converting it again with the new settings.
  const retext = (text: Element, changes: Record<string, any>) => {
    const next = { ...text, ...changes };
    const [measured] = convert([{ type: "text", id: text.id, x: next.x, y: next.y, text: next.originalText ?? next.text,
      fontSize: next.fontSize, fontFamily: next.fontFamily, strokeColor: next.strokeColor }]);
    const { width, height } = measured;
    const box = next.containerId ? get(next.containerId) : null;
    let { x, y } = next;
    if (box && box.type !== "arrow" && box.type !== "line") {
      x = next.textAlign === "left" ? box.x + 8 : next.textAlign === "right" ? box.x + box.width - width - 8 : box.x + (box.width - width) / 2;
      y = next.verticalAlign === "top" ? box.y + 8 : next.verticalAlign === "bottom" ? box.y + box.height - height - 8 : box.y + (box.height - height) / 2;
    }
    patch([text], () => ({ ...changes, x, y, width, height }));
  };

  const setOne = (id: string, key: string, value: string) => {
    const e = get(id);
    const text = e.type === "text" ? e : live().find((t) => t.containerId === e.id);
    const all = (changes: Record<string, unknown>) => patch(withText(get(id)), () => changes);
    const own = (changes: Record<string, unknown>) => patch([get(id)], () => changes);
    if (key === "color") all({ strokeColor: color(value, 0) });
    else if (key === "bg") own({ backgroundColor: color(value, 1) });
    else if (key === "fill") own({ fillStyle: pick(FILLS, value, key), ...(e.backgroundColor === "transparent" && { backgroundColor: COLORS.black[1] }) });
    else if (key === "width") own({ strokeWidth: pick(WIDTHS, value, key) });
    else if (key === "stroke") own({ strokeStyle: pick({ solid: "solid", dashed: "dashed", dotted: "dotted" }, value, key) });
    else if (key === "sloppiness") own({ roughness: pick(SLOPPINESS, value, key) });
    else if (key === "edges") own({ roundness: pick({ sharp: null, round: { type: e.type === "rectangle" ? 3 : 2 } }, value, key) });
    else if (key === "opacity") {
      const opacity = Number(value);
      if (!(opacity >= 0 && opacity <= 100)) throw new Error("opacity must be 0-100");
      all({ opacity });
    } else if (key === "font" || key === "size" || key === "align" || key === "valign") {
      if (!text) return;
      retext(text, key === "font" ? { fontFamily: pick(FONTS, value, key) }
        : key === "size" ? { fontSize: FONT_SIZES[value] ?? (Number(value) > 0 ? Number(value) : pick(FONT_SIZES, value, key)) }
        : key === "align" ? { textAlign: pick({ left: "left", center: "center", right: "right" }, value, key) }
        : { verticalAlign: pick({ top: "top", middle: "middle", bottom: "bottom" }, value, key) });
    } else if (key === "start" || key === "end") {
      if (!HEADS.includes(value)) throw new Error(`${key} must be ${HEADS.join("|")}`);
      own({ [`${key}Arrowhead`]: value === "none" ? null : value });
    } else if (key === "arrow") {
      if (!["sharp", "round", "elbow"].includes(value)) throw new Error("arrow must be sharp|round|elbow");
      if (e.type !== "arrow" && e.type !== "line") return; // "set all" also reaches shapes
      const [dx, dy] = e.points[e.points.length - 1];
      own({
        roundness: value === "round" ? { type: 2 } : null,
        points: value === "elbow" ? [[0, 0], [dx / 2, 0], [dx / 2, dy], [dx, dy]]
          : value === "round" ? [[0, 0], [dx / 2, dy / 4], [dx, dy]] : [[0, 0], [dx, dy]],
      });
    } else if (key === "link") own({ link: value || null });
    else throw new Error(`unknown setting "${key}"`);
  };

  let added = 0, edited = 0, history = 0;
  const lines = source.split("\n");
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();
    if (!line || line.startsWith("#")) continue;
    try {
      const [verb, ...tokens] = line.match(/[a-z]+="(?:\\.|[^"\\])*"|"(?:\\.|[^"\\])*"|\S+/g)!;
      const settings = tokens.filter((t) => /^[a-z]+=/.test(t)).map((t) => {
        const at = t.indexOf("=");
        const value = t.slice(at + 1);
        return [t.slice(0, at), value.startsWith('"') ? (JSON.parse(value) as string) : value];
      });
      const args = tokens.filter((t) => !/^[a-z]+=/.test(t));
      const before = new Set(live().map((e) => e.id));
      // key=value on a line that creates something styles what it made.
      const styleNew = () => {
        const made = live().filter((e) => !before.has(e.id) && !e.containerId);
        for (const e of made) for (const [key, value] of settings) setOne(e.id, key, value);
      };
      if (!COMMANDS.includes(verb)) throw new Error(`unknown command "${verb}"`);
      const quoted = args.find((t) => t.startsWith('"'));
      const label = quoted ? (JSON.parse(quoted) as string) : undefined;
      const bare = args.filter((t) => !t.startsWith('"'));
      const [id, value] = bare;
      const color = bare.slice(1).find((t) => Object.hasOwn(COLORS, t) || HEX.test(t));
      const points = bare.filter((t) => /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(t)).map((t) => t.split(",").map(Number));
      const size = bare.find((t) => /^\d+x\d+$/.test(t))?.split("x").map(Number);
      const stroke = color ? { strokeColor: COLORS[color]?.[0] ?? color } : {};

      if (verb === "mermaid") {
        if (!label) throw new Error('mermaid needs "source"');
        const { parseMermaidToExcalidraw } = await import("@excalidraw/mermaid-to-excalidraw");
        const parsed = await parseMermaidToExcalidraw(label);
        const made = convertToExcalidrawElements(parsed.elements) as Element[];
        // Place it to the right of what is already there.
        const right = live().length ? Math.max(...live().map((e) => e.x + e.width)) + 120 : 0;
        const left = Math.min(...made.map((e) => e.x));
        if (parsed.files) api.addFiles(Object.values(parsed.files));
        put(made.map((e) => ({ ...e, x: e.x - left + right })));
        added += made.length;
        styleNew();
        continue;
      }
      if (verb === "undo" || verb === "redo") {
        history += 1;
        if (lines.some((other) => other.trim() && !/^(#|undo|redo)/.test(other.trim()))) {
          throw new Error("undo and redo must be sent on their own");
        }
        document.querySelector<HTMLButtonElement>(`[data-testid="button-${verb}"]`)?.click();
        await new Promise((resolve) => setTimeout(resolve, 150));
        continue;
      }
      if (verb === "clear") {
        patch(live(), () => ({ isDeleted: true }));
        edited++;
        continue;
      }
      if (!id) throw new Error("missing id");

      if (["rect", "ellipse", "diamond", "note"].includes(verb)) {
        if (!points[0]) throw new Error("missing x,y");
        const [x, y] = points[0];
        const longest = Math.max(0, ...(label ?? "").split("\n").map((s) => s.length));
        const [width, height] = size ?? (verb === "note" ? [200, 200] : [Math.max(160, longest * 11 + 40), 80]);
        put(convert([{
          type: verb === "rect" || verb === "note" ? "rectangle" : verb,
          id: unused(id), x, y, width, height, ...stroke, roundness: { type: 3 },
          ...((color || verb === "note") && { backgroundColor: COLORS[color ?? "orange"]?.[1] ?? color, fillStyle: "solid" }),
          ...(label && { label: { text: label } }),
        }]));
        added++;
      } else if (verb === "text") {
        if (!label || !points[0]) throw new Error('text needs x,y "words"');
        const fontSize = FONT_SIZES[bare.find((t) => Object.hasOwn(FONT_SIZES, t)) ?? "M"];
        put(convert([{ type: "text", id: unused(id), x: points[0][0], y: points[0][1], text: label, fontSize, ...stroke }]));
        added++;
      } else if (verb === "frame") {
        if (!points[0] || !size) throw new Error("frame needs x,y WxH");
        const [x, y] = points[0], [width, height] = size;
        const frameId = unused(id);
        put(convert([{ type: "frame", id: frameId, children: [], name: label, x, y, width, height }])
          .map((e) => ({ ...e, x, y, width, height })));
        // Whatever sits inside belongs to the frame.
        patch(live().filter((e) => e.id !== frameId && e.type !== "frame" &&
          e.x >= x && e.y >= y && e.x + e.width <= x + width && e.y + e.height <= y + height), () => ({ frameId }));
        added++;
      } else if (verb === "arrow" || verb === "line") {
        const pair = bare.find((t) => /^[^>]+>[^>]+$/.test(t))?.split(">");
        if (!pair) throw new Error(`${verb} needs from>to`);
        const [from, to] = pair.map(get);
        const [x1, y1] = edge(from, to), [x2, y2] = edge(to, from);
        const linkId = unused(id);
        const out = convert([from, to, {
          type: verb, id: linkId, x: x1, y: y1, width: x2 - x1, height: y2 - y1, points: [[0, 0], [x2 - x1, y2 - y1]],
          start: { id: from.id }, end: { id: to.id }, ...stroke, ...(label && { label: { text: label } }),
        }]);
        // Keep the existing shapes as they are; only take their new arrow binding.
        for (const shape of [from, to]) {
          const bound = out.find((o) => o.id === shape.id)?.boundElements;
          if (bound) patch([get(shape.id)], () => ({ boundElements: bound }));
        }
        put(out.filter((o) => o.id !== from.id && o.id !== to.id));
        added++;
      } else if (verb === "pen") {
        if (points.length < 2) throw new Error("pen needs at least two x,y points");
        const [x, y] = points[0];
        const path = points.map(([px, py]) => [px - x, py - y]);
        const span = (axis: number) => Math.max(...path.map((p) => p[axis])) - Math.min(...path.map((p) => p[axis]));
        put(convert([{ type: "line", id: unused(id), x, y, ...stroke }])
          .map((e) => ({ ...e, points: path, width: span(0), height: span(1) }) as unknown as Element));
        added++;
      } else if (verb === "image") {
        if (!label || !points[0]) throw new Error('image needs x,y "/path/to/picture.png"');
        const file = await readFile(label);
        const natural = await new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error("that file is not a picture"));
          image.src = file.dataURL;
        });
        const fit = Math.min(1, 600 / Math.max(natural.width, natural.height, 1));
        const [width, height] = size ?? [natural.width * fit || 300, natural.height * fit || 200];
        const fileId = crypto.randomUUID() as never;
        api.addFiles([{ id: fileId, dataURL: file.dataURL as never, mimeType: file.mimeType as never, created: Date.now() }]);
        put(convert([{ type: "image", id: unused(id), x: points[0][0], y: points[0][1], width, height, fileId, status: "saved" }]));
        added++;
      } else if (verb === "set") {
        if (!settings.length) throw new Error("set needs key=value");
        const ids = id === "all" ? live().filter((e) => !e.containerId).map((e) => e.id) : id.split(",").map((ref) => get(ref).id);
        for (const each of ids) for (const [key, val] of settings) setOne(each, key, val);
        settings.length = 0;
        edited += ids.length;
      } else if (verb === "duplicate") {
        const source = get(id);
        if (!value || !points[0]) throw new Error("duplicate needs ID NEWID x,y");
        const copyId = unused(value);
        const [dx, dy] = [points[0][0] - source.x, points[0][1] - source.y];
        const textId = crypto.randomUUID();
        put(withText(source).map((e) => ({
          ...e, id: e.id === source.id ? copyId : textId, x: e.x + dx, y: e.y + dy, index: null,
          containerId: e.containerId ? copyId : e.containerId,
          boundElements: e.id === source.id && withText(source).length > 1 ? [{ type: "text", id: textId }] : null,
        }) as unknown as Element));
        added++;
      } else if (verb === "align" || verb === "distribute") {
        const targets = bare.slice(1).map(get);
        if (targets.length < 2) throw new Error(`${verb} needs a direction and two or more ids`);
        const moveTo = (e: Element, x: number, y: number) => {
          const [dx, dy] = [x - e.x, y - e.y];
          patch(withText(get(e.id)), (each) => ({ x: each.x + dx, y: each.y + dy }));
          reroute(get(e.id));
        };
        const low = (axis: "x" | "y") => Math.min(...targets.map((e) => e[axis]));
        const high = (axis: "x" | "y") => Math.max(...targets.map((e) => e[axis] + e[axis === "x" ? "width" : "height"]));
        if (verb === "align") {
          const x = { left: () => low("x"), center: (e: Element) => (low("x") + high("x") - e.width) / 2, right: (e: Element) => high("x") - e.width };
          const y = { top: () => low("y"), middle: (e: Element) => (low("y") + high("y") - e.height) / 2, bottom: (e: Element) => high("y") - e.height };
          if (Object.hasOwn(x, id)) targets.forEach((e) => moveTo(e, x[id as keyof typeof x](e), e.y));
          else if (Object.hasOwn(y, id)) targets.forEach((e) => moveTo(e, e.x, y[id as keyof typeof y](e)));
          else throw new Error("align left|center|right|top|middle|bottom ID ID…");
        } else {
          if (id !== "x" && id !== "y") throw new Error("distribute x|y ID ID ID…");
          const size = id === "x" ? "width" : "height";
          const sorted = [...targets].sort((a, b) => a[id] - b[id]);
          const gap = (high(id) - low(id) - sorted.reduce((sum, e) => sum + e[size], 0)) / (sorted.length - 1);
          let at = low(id);
          for (const e of sorted) {
            moveTo(e, id === "x" ? at : e.x, id === "y" ? at : e.y);
            at += e[size] + gap;
          }
        }
        edited += targets.length;
      } else if (verb === "flip") {
        if (id !== "h" && id !== "v") throw new Error("flip h|v ID");
        const target = get(value);
        if (target.points) {
          const flipped = target.points.map(([px, py]: number[]) => (id === "h" ? [target.width - px, py] : [px, target.height - py]));
          const [ox, oy] = flipped[0];
          patch([target], () => ({ x: target.x + ox, y: target.y + oy, points: flipped.map(([px, py]: number[]) => [px - ox, py - oy]) }));
        } else if (target.type === "image") {
          const [sx, sy] = target.scale ?? [1, 1];
          patch([target], () => ({ scale: id === "h" ? [-sx, sy] : [sx, -sy] }));
        }
        edited++;
      } else if (verb === "group") {
        if (bare.length < 2) throw new Error("group needs two or more ids");
        const groupId = crypto.randomUUID();
        for (const ref of bare) patch(withText(get(ref)), (e) => ({ groupIds: [...e.groupIds, groupId] }));
        edited++;
      } else {
        const target = get(id);
        if (verb === "move") {
          if (!points[0]) throw new Error("move needs x,y");
          const [dx, dy] = [points[0][0] - target.x, points[0][1] - target.y];
          const inside = target.type === "frame" ? live().filter((e) => e.frameId === target.id) : [];
          patch([...withText(target), ...inside], (e) => ({ x: e.x + dx, y: e.y + dy }));
          [target, ...inside].forEach((e) => reroute(get(e.id)));
        } else if (verb === "size") {
          if (!size) throw new Error("size needs WxH");
          patch([target], () => ({ width: size[0], height: size[1] }));
          patch(live().filter((t) => t.containerId === target.id), (t) => ({
            x: target.x + size[0] / 2 - t.width / 2, y: target.y + size[1] / 2 - t.height / 2,
          }));
          reroute(get(target.id));
        } else if (verb === "label") {
          if (label === undefined) throw new Error('label needs "words"');
          if (target.type === "frame") patch([target], () => ({ name: label }));
          else if (target.type === "text") {
            const [next] = convert([{ type: "text", id: target.id, x: target.x, y: target.y, text: label, fontSize: target.fontSize, strokeColor: target.strokeColor }]);
            patch([target], () => ({ text: next.text, originalText: next.originalText, width: next.width, height: next.height }));
          } else {
            patch(live().filter((t) => t.containerId === target.id), () => ({ isDeleted: true }));
            const out = convert([{ ...target, boundElements: [], label: { text: label, strokeColor: target.strokeColor } }]);
            const text = out.find((e) => e.type === "text")!;
            patch([get(target.id)], (e) => ({
              boundElements: [...(e.boundElements ?? []).filter((b: any) => b.type !== "text"), { type: "text", id: text.id }],
            }));
            put([{ ...text, containerId: target.id }]);
          }
        } else if (verb === "color") {
          if (!color) throw new Error(`color needs ${Object.keys(COLORS).join("|")} or #rrggbb`);
          patch(withText(target), () => stroke);
        } else if (verb === "fill") {
          const fill = value === "none" ? "transparent" : COLORS[value]?.[1] ?? (HEX.test(value ?? "") ? value : null);
          if (!fill) throw new Error(`fill needs ${Object.keys(COLORS).join("|")}, #rrggbb or none`);
          patch([target], () => ({ backgroundColor: fill, fillStyle: "solid" }));
        } else if (verb === "style") {
          if (!["solid", "dashed", "dotted"].includes(value)) throw new Error("style needs solid|dashed|dotted");
          patch([target], () => ({ strokeStyle: value }));
        } else if (verb === "width") {
          const widths: Record<string, number> = { thin: 1, medium: 2, bold: 4 };
          if (!widths[value]) throw new Error("width needs thin|medium|bold");
          patch([target], () => ({ strokeWidth: widths[value] }));
        } else if (verb === "forward" || verb === "backward") {
          const moving = new Set(withText(target).map((e) => e.id));
          const picked = elements.filter((e) => moving.has(e.id));
          const rest = elements.filter((e) => !moving.has(e.id));
          const here = elements.findIndex((e) => e.id === target.id);
          const below = elements.slice(0, here).filter((e) => !moving.has(e.id)).length;
          rest.splice(Math.max(0, below + (verb === "forward" ? 1 : -1)), 0, ...picked.map((e) => ({ ...e, index: null }) as unknown as Element));
          elements = rest;
        } else if (verb === "front" || verb === "back") {
          const moving = new Set(withText(target).map((e) => e.id));
          const picked = elements.filter((e) => moving.has(e.id));
          const rest = elements.filter((e) => !moving.has(e.id));
          // The stacking keys are rebuilt by the editor from the array order.
          elements = (verb === "front" ? [...rest, ...picked] : [...picked, ...rest])
            .map((e) => (moving.has(e.id) ? ({ ...e, index: null } as unknown as Element) : e));
        } else if (verb === "lock" || verb === "unlock") {
          patch(withText(target), () => ({ locked: verb === "lock" }));
        } else if (verb === "ungroup") {
          patch(withText(target), () => ({ groupIds: [] }));
        } else if (verb === "del") {
          const gone = new Set([target.id]);
          for (const e of live()) {
            if (e.startBinding?.elementId === target.id || e.endBinding?.elementId === target.id) gone.add(e.id);
          }
          for (const e of live()) if (e.containerId && gone.has(e.containerId)) gone.add(e.id);
          patch(live().filter((e) => e.frameId === target.id), () => ({ frameId: null }));
          patch(live().filter((e) => gone.has(e.id)), () => ({ isDeleted: true }));
        }
        edited++;
      }
      if (settings.length) styleNew();
    } catch (error) {
      throw new Error(`line ${index + 1}: ${(error as Error).message}. Nothing was changed.`);
    }
  }

  if (!history) {
    api.updateScene({ elements, captureUpdate: CaptureUpdateAction.IMMEDIATELY });
    if (added) api.setViewport({ target: live() as any });
  }
  return `ok: +${added} items, ${edited + history} edits`;
};

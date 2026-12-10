import {
  ArrowUpRight, Circle, Diamond, Eraser, Frame, Hand, Highlighter, Image, LassoSelect,
  Minus, MousePointer2, PaintBucket, PenLine, Shapes, Square, StickyNote, Type,
} from "lucide-react";

// Default order: select, then write, then shapes, then the rest.
export const TOOLS = [
  { id: "selection", label: "Select", key: "V", Icon: MousePointer2 },
  { id: "hand", label: "Pan", key: "H", Icon: Hand },
  { id: "freedraw", label: "Pen", key: "P", Icon: PenLine },
  { id: "text", label: "Text", key: "T", Icon: Type },
  { id: "stickynote", label: "Sticky note", key: "N", Icon: StickyNote },
  { id: "rectangle", label: "Box", key: "R", Icon: Square },
  { id: "ellipse", label: "Circle", key: "O", Icon: Circle },
  { id: "diamond", label: "Diamond", key: "D", Icon: Diamond },
  { id: "arrow", label: "Arrow", key: "A", Icon: ArrowUpRight },
  { id: "line", label: "Line", key: "L", Icon: Minus },
  { id: "eraser", label: "Eraser", key: "E", Icon: Eraser },
  { id: "image", label: "Image", key: "9", Icon: Image },
  { id: "frame", label: "Frame", key: "F", Icon: Frame },
  { id: "bucketfill", label: "Fill", key: "B", Icon: PaintBucket },
  { id: "autoshape", label: "Sketch to shape", key: "⇧X", Icon: Shapes },
  { id: "lasso", label: "Lasso", key: "", Icon: LassoSelect },
  { id: "laser", label: "Laser pointer", key: "K", Icon: Highlighter },
] as const;

export type ToolId = (typeof TOOLS)[number]["id"];

export const DEFAULT_ORDER: ToolId[] = TOOLS.map((tool) => tool.id);
// Everything is on; what does not fit the window moves under "More tools".
export const DEFAULT_OFF: ToolId[] = [];

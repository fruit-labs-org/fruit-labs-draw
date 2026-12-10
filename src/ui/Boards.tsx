import { Button, Drawer, IconButton } from "@fruit-labs/design";
import { Plus, Trash2 } from "lucide-react";
import type { Boards as BoardList } from "../scene";

type Props = {
  open: boolean;
  boards: BoardList;
  onClose: () => void;
  onNew: () => void;
  onPick: (id: string) => void;
  onDelete: (id: string) => void;
};

export function Boards({ open, boards, onClose, onNew, onPick, onDelete }: Props) {
  return (
    <Drawer open={open} onClose={onClose} title="Your boards" width={340}>
      <div className="fb-stack">
        <Button icon={<Plus size={16} />} onClick={onNew}>New board</Button>
        <p className="fb-note">Every board saves itself as you work.</p>
        {[...boards.list].sort((a, b) => b.updated - a.updated).map((board) => (
          <div className="fb-board" key={board.id} data-current={board.id === boards.current}>
            <button onClick={() => onPick(board.id)} aria-current={board.id === boards.current}>
              <strong>{board.name || "Untitled"}</strong>
              <span>{new Date(board.updated).toLocaleString()}</span>
            </button>
            <IconButton size="sm" variant="plain" label={`Delete ${board.name || "Untitled"}`}
              icon={<Trash2 size={14} />} onClick={() => onDelete(board.id)} />
          </div>
        ))}
      </div>
    </Drawer>
  );
}

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Priority } from "@/pages/Priorities";

interface Props {
  item: Priority;
  rank: number;
  isActive: boolean;
  isOver: boolean;
  onRemove: (id: string) => void;
}

const SortableItem = ({ item, rank, isActive, isOver, onRemove }: Props) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        "group flex items-center gap-3 rounded-lg border bg-white px-3 py-3 hover:border-slate-300 hover:shadow-sm",
        isActive && "z-10 shadow-lg ring-2 ring-primary",
        isOver && "border-primary",
      )}
    >
      <button {...attributes} {...listeners} className="cursor-grab text-muted-foreground active:cursor-grabbing" aria-label={`Drag ${item.title}`}>
        <GripVertical className="h-4 w-4" />
      </button>
      <span className={cn("w-6 text-sm font-semibold", rank <= 3 ? "text-primary" : "text-muted-foreground")}>{rank}</span>
      <span className="flex-1">{item.title}</span>
      <button onClick={() => onRemove(item.id)} className="text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100" aria-label="Remove">
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
};

export default SortableItem;

import { useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import SortableItem from "@/components/SortableItem";

export type Priority = { id: string; title: string };

const MAX_PRIORITIES = 7;

const initial: Priority[] = [
  { id: "p1", title: "Ship the mobile beta" },
  { id: "p2", title: "Hire a second designer" },
  { id: "p3", title: "Cut cloud costs by 20%" },
  { id: "p4", title: "Close two enterprise pilots" },
  { id: "p5", title: "Rewrite the onboarding emails" },
];

const Priorities = () => {
  const [items, setItems] = useState<Priority[]>(initial);
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
  const [overId, setOverId] = useState<UniqueIdentifier | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setOverId(null);
    if (over && active.id !== over.id) {
      setItems((list) => {
        const oldIndex = list.findIndex((i) => i.id === active.id);
        const newIndex = list.findIndex((i) => i.id === over.id);
        return arrayMove(list, oldIndex, newIndex);
      });
    }
  };

  const handleDragCancel = () => {
    setActiveId(null);
    setOverId(null);
  };

  const addPriority = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    if (items.length >= MAX_PRIORITIES) {
      toast.warning(`Keep it focused: ${MAX_PRIORITIES} priorities max. Remove one first.`);
      return;
    }
    setItems((list) => [...list, { id: crypto.randomUUID(), title: draft.trim() }]);
    setDraft("");
  };

  const removePriority = (id: string) => {
    setItems((list) => list.filter((i) => i.id !== id));
    toast("Priority removed");
  };

  const save = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 700));
    setSaving(false);
    toast.success("Priorities saved and shared with your team");
  };

  return (
    <div className="container mx-auto max-w-xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Quarter priorities</h1>
          <p className="text-sm text-muted-foreground">Drag to rank. The top three go on everyone's dashboard.</p>
        </div>
        <Button onClick={save} disabled={saving}>
          {saving ? "Saving..." : "Save"}
        </Button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={({ over }) => setOverId(over?.id ?? null)}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext items={items} strategy={verticalListSortingStrategy}>
          <ul className="space-y-2">
            {items.map((item, index) => (
              <SortableItem
                key={item.id}
                item={item}
                rank={index + 1}
                isActive={activeId === item.id}
                isOver={overId === item.id && activeId !== item.id}
                onRemove={removePriority}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      <form onSubmit={addPriority} className="mt-4 flex gap-2">
        <Input placeholder="Add a priority" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <Button type="submit" variant="outline">
          <Plus className="h-4 w-4" /> Add
        </Button>
      </form>
    </div>
  );
};

export default Priorities;

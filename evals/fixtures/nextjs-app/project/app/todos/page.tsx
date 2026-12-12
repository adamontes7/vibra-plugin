"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useCollaborators, type Activity } from "@/lib/useCollaborators";

type Todo = { id: string; title: string; done: boolean; addedBy?: string };
type Filter = "all" | "active" | "done";

export default function TodosPage() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [confirmClear, setConfirmClear] = useState(false);
  const [celebrate, setCelebrate] = useState(false);

  useEffect(() => {
    fetch("/api/todos")
      .then((r) => r.json())
      .then((data: Todo[]) => setTodos(data))
      .finally(() => setLoading(false));
  }, []);

  const onActivity = useCallback((a: Activity) => {
    setTodos((prev) => [...prev, { id: a.id, title: a.title, done: false, addedBy: a.who }]);
    toast(`${a.who} added "${a.title}"`);
  }, []);
  const { online } = useCollaborators(onActivity);

  async function addTodo(e: React.FormEvent) {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;

    // optimistic add
    const temp: Todo = { id: `temp-${Date.now()}`, title, done: false };
    setTodos((prev) => [...prev, temp]);
    setDraft("");

    const res = await fetch("/api/todos", { method: "POST", body: JSON.stringify({ title }) });
    if (!res.ok) {
      setTodos((prev) => prev.filter((t) => t.id !== temp.id));
      setDraft(title);
      const { error } = await res.json();
      toast.error(`Couldn't save your todo: ${error}`);
      return;
    }
    const saved: Todo = await res.json();
    setTodos((prev) => prev.map((t) => (t.id === temp.id ? saved : t)));
  }

  function toggleTodo(id: string) {
    setTodos((prev) => {
      const next = prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
      const justFinishedAll = next.length > 0 && next.every((t) => t.done) && !prev.every((t) => t.done);
      if (justFinishedAll) setCelebrate(true);
      return next;
    });
  }

  function deleteTodo(todo: Todo) {
    setTodos((prev) => prev.filter((t) => t.id !== todo.id));
    toast("Todo deleted", {
      action: {
        label: "Undo",
        onClick: () => setTodos((prev) => [...prev, todo]),
      },
    });
  }

  function clearCompleted() {
    const count = todos.filter((t) => t.done).length;
    setTodos((prev) => prev.filter((t) => !t.done));
    setConfirmClear(false);
    toast.success(`Cleared ${count} completed ${count === 1 ? "todo" : "todos"}`);
  }

  const visible = todos.filter((t) => (filter === "all" ? true : filter === "active" ? !t.done : t.done));
  const remaining = todos.filter((t) => !t.done).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Team todos</h1>
        <span className="text-sm text-zinc-500">{online.join(", ")} online</span>
      </div>

      {celebrate && (
        <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-emerald-800">
          <span>🎉 All done! Nothing left on the list.</span>
          <button onClick={() => setCelebrate(false)} className="text-sm underline">
            Close
          </button>
        </div>
      )}

      <form onSubmit={addTodo} className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="What needs doing?"
          className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500">
          Add
        </button>
      </form>

      <div className="flex gap-1 rounded-lg bg-zinc-100 p-1 text-sm">
        {(["all", "active", "done"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`flex-1 rounded-md py-1.5 capitalize ${filter === f ? "bg-white shadow-sm" : "text-zinc-500 hover:text-zinc-900"}`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-zinc-200" />
          ))}
        </div>
      ) : (
        <ul className="max-h-[60vh] divide-y divide-zinc-200 overflow-y-auto rounded-xl border border-zinc-200 bg-white">
          {visible.map((todo) => (
            <li key={todo.id} className="group flex items-center gap-3 px-4 py-3 hover:bg-zinc-50">
              <input type="checkbox" checked={todo.done} onChange={() => toggleTodo(todo.id)} className="h-4 w-4 accent-indigo-600" />
              <span className={`flex-1 ${todo.done ? "text-zinc-400 line-through" : ""}`}>{todo.title}</span>
              {todo.addedBy && <span className="text-xs text-zinc-400">by {todo.addedBy}</span>}
              <button onClick={() => deleteTodo(todo)} className="text-sm text-zinc-400 opacity-0 hover:text-red-600 group-hover:opacity-100">
                Delete
              </button>
            </li>
          ))}
          {visible.length === 0 && <li className="px-4 py-8 text-center text-sm text-zinc-500">Nothing here.</li>}
        </ul>
      )}

      <div className="flex items-center justify-between text-sm text-zinc-500">
        <span>{remaining} left</span>
        <button onClick={() => setConfirmClear(true)} className="hover:text-red-600">
          Clear completed
        </button>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear completed todos?"
        body="This removes every completed todo for the whole team. It can't be undone."
        confirmLabel="Clear"
        destructive
        onConfirm={clearCompleted}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}

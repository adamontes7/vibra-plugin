"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import ConfirmDialog from "@/components/ConfirmDialog";

type Tab = "profile" | "notifications" | "danger";

const toggles = [
  { key: "emailDigest", label: "Daily email digest", hint: "A summary of what your team did yesterday" },
  { key: "mentions", label: "Mentions", hint: "Email me when someone @mentions me" },
  { key: "weekStartsMonday", label: "Week starts on Monday", hint: "Used for due dates and the calendar" },
] as const;

type Prefs = Record<(typeof toggles)[number]["key"], boolean>;

export default function SettingsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("notifications");
  const [prefs, setPrefs] = useState<Prefs>({ emailDigest: true, mentions: true, weekStartsMonday: false });
  const [dirty, setDirty] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function flip(key: keyof Prefs) {
    setPrefs((p) => ({ ...p, [key]: !p[key] }));
    setDirty(true);
  }

  async function save() {
    await new Promise((r) => setTimeout(r, 400));
    setDirty(false);
    toast.success("Settings saved");
  }

  async function deleteAccount() {
    setConfirmDelete(false);
    await new Promise((r) => setTimeout(r, 800));
    toast("Your account has been deleted. Sorry to see you go.");
    router.push("/");
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <div className="flex gap-4 border-b border-zinc-200 text-sm">
        {(["profile", "notifications", "danger"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`-mb-px border-b-2 pb-2 capitalize ${tab === t ? "border-indigo-600 text-zinc-900" : "border-transparent text-zinc-500 hover:text-zinc-900"}`}
          >
            {t === "danger" ? "Danger zone" : t}
          </button>
        ))}
      </div>

      {tab === "profile" && <p className="text-sm text-zinc-500">Profile editing is coming soon.</p>}

      {tab === "notifications" && (
        <div className="space-y-4">
          {toggles.map((t) => (
            <div key={t.key} className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-4 py-3">
              <div>
                <div className="font-medium">{t.label}</div>
                <div className="text-sm text-zinc-500">{t.hint}</div>
              </div>
              <button
                role="switch"
                aria-checked={prefs[t.key]}
                onClick={() => flip(t.key)}
                className={`relative h-6 w-11 rounded-full transition-colors ${prefs[t.key] ? "bg-indigo-600" : "bg-zinc-300"}`}
              >
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${prefs[t.key] ? "left-5" : "left-0.5"}`} />
              </button>
            </div>
          ))}
          <button
            onClick={save}
            disabled={!dirty}
            className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            Save changes
          </button>
        </div>
      )}

      {tab === "danger" && (
        <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-800">Deleting your account removes you from every list. This can&apos;t be undone.</p>
          <button onClick={() => setConfirmDelete(true)} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500">
            Delete my account
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete your account?"
        body="You'll lose access to every Taskly list. Your teammates keep their todos."
        confirmLabel="Delete account"
        destructive
        onConfirm={deleteAccount}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}

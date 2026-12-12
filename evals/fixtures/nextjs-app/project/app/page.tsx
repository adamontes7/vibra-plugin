import Link from "next/link";

export default function Home() {
  return (
    <section className="space-y-6 py-12 text-center">
      <h1 className="text-4xl font-bold tracking-tight">Get things done, together</h1>
      <p className="text-zinc-600">Taskly keeps your team&apos;s todos in one shared list. Free for up to 3 people.</p>
      <div className="flex justify-center gap-3">
        <Link href="/signup" className="rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-500">
          Start for free
        </Link>
        <Link href="/todos" className="rounded-lg border border-zinc-300 px-5 py-2.5 font-medium hover:bg-zinc-100">
          See a demo list
        </Link>
      </div>
    </section>
  );
}

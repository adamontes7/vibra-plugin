import Link from "next/link";

export default async function CheckoutSuccessPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order } = await searchParams;

  return (
    <div className="mx-auto max-w-sm space-y-6 py-10 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-600">✓</div>
      <h1 className="text-2xl font-semibold">Payment successful</h1>
      <p className="text-zinc-600">You&apos;re on Taskly Pro. A receipt is on its way to your inbox.</p>
      {order && <p className="font-mono text-xs text-zinc-400">Order {order}</p>}
      <Link href="/todos" className="inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-500">
        Back to my todos
      </Link>
    </div>
  );
}

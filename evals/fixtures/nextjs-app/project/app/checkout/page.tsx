"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CheckoutPage() {
  const router = useRouter();
  const [card, setCard] = useState("");
  const [status, setStatus] = useState<"idle" | "processing" | "failed">("idle");
  const [message, setMessage] = useState("");

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    setStatus("processing");
    const res = await fetch("/api/checkout", { method: "POST", body: JSON.stringify({ card }) });
    const data = (await res.json()) as { ok: boolean; message?: string; orderId?: string };

    if (!data.ok) {
      setStatus("failed");
      setMessage(data.message ?? "Payment failed");
      return;
    }
    router.push(`/checkout/success?order=${data.orderId}`);
  }

  return (
    <div className="mx-auto max-w-sm space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Upgrade to Taskly Pro</h1>
        <p className="text-zinc-600">$8 per person per month. Unlimited lists and teammates.</p>
      </div>

      {status === "failed" && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {message}
        </div>
      )}

      <form onSubmit={pay} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Card number</span>
          <input
            inputMode="numeric"
            value={card}
            onChange={(e) => setCard(e.target.value)}
            placeholder="4242 4242 4242 4242"
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 font-mono outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </label>
        <button
          type="submit"
          disabled={status === "processing"}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
        >
          {status === "processing" && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
          {status === "processing" ? "Processing payment..." : "Pay $8"}
        </button>
      </form>
    </div>
  );
}

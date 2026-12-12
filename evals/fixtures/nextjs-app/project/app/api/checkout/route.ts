import { NextResponse } from "next/server";

// Fake payment processor. Card numbers ending in 0002 are declined, like Stripe's test cards.
export async function POST(req: Request) {
  const { card } = (await req.json()) as { card?: string };
  await new Promise((r) => setTimeout(r, 1200));

  const digits = (card ?? "").replace(/\s/g, "");
  if (digits.length < 12) {
    return NextResponse.json({ ok: false, message: "Enter a full card number" }, { status: 400 });
  }
  if (digits.endsWith("0002")) {
    return NextResponse.json({ ok: false, message: "Your card was declined. Try another card." }, { status: 402 });
  }
  return NextResponse.json({ ok: true, orderId: `ord_${Date.now()}` });
}

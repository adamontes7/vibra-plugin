// Fake backend for the demo. Swap for the real API later.

export type Transaction = {
  id: string;
  name: string;
  amount: number; // negative = money out
  note: string;
  date: string;
};

export const BALANCE = 248.5;

let seed: Transaction[] = [
  { id: "t1", name: "Maya Chen", amount: -24, note: "Pizza night", date: "Today" },
  { id: "t2", name: "Jordan Lee", amount: 60, note: "Concert tickets", date: "Yesterday" },
  { id: "t3", name: "Corner Coffee", amount: -4.75, note: "Flat white", date: "Yesterday" },
  { id: "t4", name: "Sam Rivera", amount: -15, note: "Uber split", date: "Mon" },
  { id: "t5", name: "Priya Patel", amount: 32.4, note: "Groceries", date: "Sun" },
  { id: "t6", name: "Rent pot", amount: -400, note: "December", date: "Dec 1" },
  { id: "t7", name: "Alex Kim", amount: 12, note: "Movie", date: "Nov 29" },
  { id: "t8", name: "Bookshop", amount: -18.99, note: "Birthday present", date: "Nov 28" },
];

let refreshCount = 0;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function fetchTransactions(): Promise<Transaction[]> {
  await wait(800);
  refreshCount += 1;
  // every third refresh fails so the error state can be tested
  if (refreshCount % 3 === 0) throw new Error("Network request failed");
  if (refreshCount > 1) {
    seed = [{ id: `t${Date.now()}`, name: "Jordan Lee", amount: 8, note: "Snacks", date: "Just now" }, ...seed];
  }
  return seed;
}

export async function sendPayment(amount: number, to: string): Promise<{ ok: true; ref: string } | { ok: false; reason: string }> {
  await wait(1500);
  // amounts ending in .13 are declined by the "bank"
  if (Math.round(amount * 100) % 100 === 13) return { ok: false, reason: "Your bank declined this payment." };
  return { ok: true, ref: `PKT-${Math.floor(Math.random() * 1e6)}` };
}

export async function requestMoney(amount: number, from: string): Promise<void> {
  await wait(600);
}

import { useEffect, useState } from "react";

export type Incoming = { id: string; from: string; amount: number; note: string };

// Pretend push channel: someone pays you 12 seconds after launch.
export function useIncomingPayments() {
  const [latest, setLatest] = useState<Incoming | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setLatest({ id: "in1", from: "Alex Kim", amount: 20, note: "Thanks for lunch!" });
    }, 12000);
    return () => clearTimeout(t);
  }, []);

  return { latest, clear: () => setLatest(null) };
}

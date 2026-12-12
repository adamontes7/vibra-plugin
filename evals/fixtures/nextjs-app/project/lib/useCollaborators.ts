"use client";

import { useEffect, useState } from "react";

export type Activity = { id: string; who: string; title: string };

const fakeFeed: Activity[] = [
  { id: "a1", who: "Sam", title: "Order more coffee" },
  { id: "a2", who: "Priya", title: "Update the pricing page" },
  { id: "a3", who: "Sam", title: "Fix the login bug" },
];

// Pretend websocket: a teammate adds a todo every ~20s.
export function useCollaborators(onActivity: (a: Activity) => void) {
  const [online, setOnline] = useState(["Sam", "Priya"]);

  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      if (i >= fakeFeed.length) return;
      onActivity(fakeFeed[i]);
      i += 1;
    }, 20000);
    return () => clearInterval(timer);
  }, [onActivity]);

  return { online, setOnline };
}

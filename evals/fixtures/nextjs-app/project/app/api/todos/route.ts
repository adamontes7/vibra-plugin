import { NextResponse } from "next/server";

// In-memory for the demo. Resets when the server restarts.
let todos = [
  { id: "1", title: "Write the onboarding email", done: false },
  { id: "2", title: "Book the team offsite", done: false },
  { id: "3", title: "Review Q3 numbers", done: true },
];

export async function GET() {
  return NextResponse.json(todos);
}

export async function POST(req: Request) {
  const { title } = (await req.json()) as { title?: string };
  if (!title || title.length > 120) {
    return NextResponse.json({ error: "Title must be 1-120 characters" }, { status: 422 });
  }
  // Simulates a flaky backend so the error path can be tried: any title containing "offline" fails.
  if (title.toLowerCase().includes("offline")) {
    return NextResponse.json({ error: "Couldn't reach the server" }, { status: 503 });
  }
  const todo = { id: crypto.randomUUID(), title, done: false };
  todos = [...todos, todo];
  return NextResponse.json(todo, { status: 201 });
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/todos", label: "Todos" },
  { href: "/checkout", label: "Upgrade" },
  { href: "/settings", label: "Settings" },
];

export default function Nav() {
  const pathname = usePathname();

  return (
    <header className="border-b border-zinc-200 bg-white">
      <nav className="mx-auto flex max-w-2xl items-center gap-6 px-4 py-3">
        <Link href="/" className="font-semibold text-indigo-600">
          Taskly
        </Link>
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`text-sm hover:text-indigo-600 ${pathname === l.href ? "font-medium text-zinc-900" : "text-zinc-500"}`}
          >
            {l.label}
          </Link>
        ))}
        <Link href="/signup" className="ml-auto rounded-md bg-indigo-600 px-3 py-1.5 text-sm text-white hover:bg-indigo-500">
          Sign up
        </Link>
      </nav>
    </header>
  );
}

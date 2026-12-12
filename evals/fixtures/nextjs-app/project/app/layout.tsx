import type { Metadata } from "next";
import { Toaster } from "sonner";
import Nav from "@/components/Nav";
import "./globals.css";

export const metadata: Metadata = {
  title: "Taskly",
  description: "Shared todo lists for small teams",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main className="mx-auto max-w-2xl px-4 py-10">{children}</main>
        <Toaster position="bottom-right" richColors />
      </body>
    </html>
  );
}

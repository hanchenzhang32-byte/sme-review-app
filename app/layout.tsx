import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "SME Review",
  description: "Review LLM tag mappings and early warning alerts for UK small companies",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <header className="top">
          <nav>
            <Link href="/" className="brand">SME Review</Link>
            <Link href="/review">Mapping review</Link>
            <Link href="/review/log">Audit log</Link>
            <Link href="/companies">Companies</Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}

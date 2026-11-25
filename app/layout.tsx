import type { Metadata } from "next";
import Link from "next/link";
import { isDemo } from "@/lib/demo";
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
        {isDemo() && (
          <div className="demo">
            Demo site: anyone can try the review form, so decisions here are cleared once a day.
          </div>
        )}
        <main>{children}</main>
      </body>
    </html>
  );
}

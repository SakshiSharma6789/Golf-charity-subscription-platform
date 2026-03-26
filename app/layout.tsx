import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = {
  title: "Digital Heroes - Golf Charity Subscription",
  description: "Subscription golf + monthly prize draws that fund charity.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen bg-gradient-to-b from-white via-white to-slate-50">
          <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/70 backdrop-blur">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
              <Link href="/" className="text-sm font-semibold tracking-tight text-slate-900">
                Digital Heroes
              </Link>
              <nav className="flex flex-wrap items-center gap-3 text-sm sm:gap-4">
                <Link href="/charities" className="text-slate-700 hover:text-slate-900">
                  Charities
                </Link>
                <Link href="/dashboard" className="text-slate-700 hover:text-slate-900">
                  Dashboard
                </Link>
                <Link href="/admin" className="text-slate-700 hover:text-slate-900">
                  Admin
                </Link>
                <Link href="/login" className="text-slate-700 hover:text-slate-900">
                  Login
                </Link>
                <Link
                  href="/subscribe"
                  className="rounded-full bg-slate-900 px-4 py-2 text-white hover:bg-slate-800"
                >
                  Plans
                </Link>
              </nav>
            </div>
          </header>

          <main className="mx-auto max-w-6xl px-4">{children}</main>

          <footer className="mt-12 border-t border-slate-200/70 py-8 text-sm text-slate-600">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              {/* <div>Built for the PRD: Subscription + Scores + Monthly Draws + Charity.</div> */}
              <div className="text-xs">Not affiliated with any real charities in this demo.</div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}


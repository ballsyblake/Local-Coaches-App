import Link from "next/link";
import type { Role } from "@prisma-client";
import { APP_NAME } from "@/lib/brand";

const NAV: Record<Role, { href: string; label: string }[]> = {
  COACH: [
    { href: "/coach", label: "Home" },
    { href: "/vacancies", label: "Vacancies" },
    { href: "/matches", label: "Matches" },
    { href: "/coach/profile", label: "Profile" },
    { href: "/account", label: "Account" },
  ],
  CLUB_ADMIN: [
    { href: "/club", label: "Home" },
    { href: "/club/vacancies", label: "Vacancies" },
    { href: "/coaches", label: "Coaches" },
    { href: "/matches", label: "Matches" },
    { href: "/club/profile", label: "Club" },
    { href: "/account", label: "Account" },
  ],
  ADMIN: [
    { href: "/admin", label: "Verification" },
    { href: "/admin/reference", label: "Reference data" },
    { href: "/account", label: "Account" },
  ],
};

export function AppShell({ role, email, children }: { role: Role; email: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-ink-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="font-semibold text-brand-800">
            {APP_NAME}
          </Link>
          <nav className="order-3 -mx-1 flex w-full flex-wrap gap-1 sm:order-none sm:w-auto sm:flex-1">
            {NAV[role].map((item) => (
              <Link key={item.href} href={item.href} className="rounded px-2 py-1 text-sm text-ink-700 hover:bg-ink-100 hover:text-ink-900">
                {item.label}
              </Link>
            ))}
          </nav>
          <form action="/logout" method="post" className="ml-auto flex items-center gap-3 sm:ml-0">
            <span className="hidden max-w-48 truncate text-xs text-ink-500 md:inline">{email}</span>
            <button className="text-sm text-ink-600 hover:text-ink-900">Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-8">{children}</main>
    </div>
  );
}

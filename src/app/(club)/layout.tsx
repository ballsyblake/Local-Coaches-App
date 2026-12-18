import { AppShell } from "@/components/app-shell";
import { requireRole } from "@/lib/auth";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("CLUB_ADMIN");
  return (
    <AppShell role={user.role} email={user.email}>
      {children}
    </AppShell>
  );
}

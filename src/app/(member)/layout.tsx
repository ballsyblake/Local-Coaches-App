import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/lib/auth";

/** Pages every role shares: matches, messages and the account page. */
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <AppShell role={user.role} email={user.email}>
      {children}
    </AppShell>
  );
}

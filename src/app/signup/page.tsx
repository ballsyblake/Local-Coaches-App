import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, homePathFor } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { LinkForm } from "../login/link-form";

export const metadata = { title: "Create an account" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ as?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user));
  const { as } = await searchParams;
  const initialRole = as === "club" ? "CLUB_ADMIN" : as === "coach" ? "COACH" : undefined;

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <Link href="/" className="text-sm font-semibold text-brand-700">
        {APP_NAME}
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-semibold">Create an account</h1>
      <div className="card">
        <LinkForm mode="signup" initialRole={initialRole} />
      </div>
      <p className="mt-6 text-sm text-ink-600">
        Already registered?{" "}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </main>
  );
}

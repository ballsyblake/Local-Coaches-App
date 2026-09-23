import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, homePathFor } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { Notice } from "@/components/ui";
import { LinkForm } from "./link-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user));
  const { error } = await searchParams;

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <Link href="/" className="text-sm font-semibold text-brand-700">
        {APP_NAME}
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-semibold">Sign in</h1>
      {error === "expired" && (
        <div className="mb-4">
          <Notice tone="amber">That link has expired or was already used. Request a new one.</Notice>
        </div>
      )}
      <div className="card">
        <LinkForm mode="signin" />
      </div>
      <p className="mt-6 text-sm text-ink-600">
        New here?{" "}
        <Link href="/signup" className="link">
          Create an account
        </Link>
      </p>
    </main>
  );
}

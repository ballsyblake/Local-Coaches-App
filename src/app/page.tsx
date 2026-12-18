import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, homePathFor } from "@/lib/auth";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";

export default async function Home({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(homePathFor(user));
  const { deleted } = await searchParams;

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-4 py-12">
      {deleted && (
        <p className="mb-6 rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
          Your account and everything in it has been deleted.
        </p>
      )}
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">{APP_NAME}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{APP_TAGLINE}</h1>
      <p className="mt-4 text-ink-700">
        Clubs post coaching roles. Coaches build a profile with accreditations checked by our team.
        Contact details are shared only when both sides say they&apos;re interested.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link href="/signup?as=coach" className="card block hover:border-brand-300">
          <p className="font-semibold">I&apos;m a coach</p>
          <p className="mt-1 text-sm text-ink-600">Find roles that match your qualifications, age groups and location.</p>
        </Link>
        <Link href="/signup?as=club" className="card block hover:border-brand-300">
          <p className="font-semibold">I run a club</p>
          <p className="mt-1 text-sm text-ink-600">Post vacancies and find verified coaches near your ground.</p>
        </Link>
      </div>
      <p className="mt-8 text-sm text-ink-600">
        Already have an account?{" "}
        <Link href="/login" className="link">
          Sign in
        </Link>
      </p>
    </main>
  );
}

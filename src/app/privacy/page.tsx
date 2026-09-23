import Link from "next/link";
import { APP_NAME } from "@/lib/brand";

export const metadata = { title: "Your information" };

/**
 * Plain-language summary of how the app handles personal information. A
 * starting point written from what the code actually does — have it reviewed
 * before launch; it is not legal advice.
 */
export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 text-ink-800">
      <Link href="/" className="text-sm font-semibold text-brand-700">
        {APP_NAME}
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">How your information is handled</h1>
      <div className="mt-6 space-y-4 text-sm leading-6">
        <p>We collect only what's needed to match coaches with clubs.</p>
        <h2 className="pt-2 font-semibold">What we hold</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your email address, to sign you in and send notifications you can turn off.</li>
          <li>
            Coaches: name, suburb (never a street address), travel distance, optional phone number, coaching
            accreditations with evidence you upload, experience, preferences and a short bio.
          </li>
          <li>Clubs: club name, suburb, competition levels and a contact person&apos;s name, email and optional phone.</li>
        </ul>
        <h2 className="pt-2 font-semibold">Who sees it</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Nothing is public. Every page needs you to be signed in, and search engines are told not to index it.</li>
          <li>Before a match, clubs see a coach&apos;s first name and surname initial, suburb, accreditations and preferences.</li>
          <li>
            Email addresses and phone numbers are shared only once both a coach and a club have said they&apos;re
            interested in the same role.
          </li>
          <li>Accreditation evidence is visible only to you and to our verification team.</li>
          <li>We don&apos;t store working-with-children check numbers. Clubs check those directly with you.</li>
        </ul>
        <h2 className="pt-2 font-semibold">Deleting your account</h2>
        <p>
          You can delete your account at any time from the Account page. Your profile, uploaded evidence, interests,
          matches and messages are permanently removed straight away.
        </p>
      </div>
    </main>
  );
}

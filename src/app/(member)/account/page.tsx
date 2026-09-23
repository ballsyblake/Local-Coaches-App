import { requireUser } from "@/lib/auth";
import { SubmitButton } from "@/components/submit-button";
import { PageHeader } from "@/components/ui";
import { setNotifications } from "./actions";
import { DeleteAccountForm } from "./delete-form";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div className="space-y-6">
      <PageHeader title="Account" description={user.email} />
      <section className="card">
        <h2 className="mb-3 font-semibold">Email notifications</h2>
        <form action={setNotifications} className="space-y-3">
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="notify" className="mt-1" defaultChecked={user.notifyByEmail} />
            <span>Email me when someone is interested, and when I match. Sign-in links are always sent.</span>
          </label>
          <SubmitButton className="btn-secondary">Save</SubmitButton>
        </form>
      </section>
      {user.role !== "ADMIN" && (
        <section className="card border-red-200">
          <h2 className="font-semibold text-red-800">Delete account</h2>
          <p className="mt-1 mb-4 text-sm text-ink-700">
            {user.role === "CLUB_ADMIN"
              ? "Removes your account. If you're the club's only admin, the club, its vacancies, matches and messages are deleted too."
              : "Removes your profile, qualifications and evidence, interests, matches and messages."}{" "}
            This happens immediately and can&apos;t be undone.
          </p>
          <DeleteAccountForm email={user.email} />
        </section>
      )}
    </div>
  );
}

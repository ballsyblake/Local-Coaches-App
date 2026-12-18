import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { formatDate, formatDateTime, fullName } from "@/lib/format";
import { matchForUser } from "@/lib/matches";
import { BackLink, EmptyState, PageHeader } from "@/components/ui";
import { MessageForm } from "./message-form";

export const metadata = { title: "Match" };

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const match = await matchForUser(user, id);
  if (!match) notFound();

  const isCoach = user.role === "COACH";
  const club = match.vacancy.club;

  return (
    <div className="space-y-6">
      <div>
        <BackLink href="/matches">Matches</BackLink>
        <PageHeader
          title={isCoach ? club.name : fullName(match.coach)}
          description={`${match.vacancy.title} · matched ${formatDate(match.createdAt)}`}
        />
      </div>

      <section className="card">
        <h2 className="mb-3 font-semibold">Contact details</h2>
        {isCoach ? (
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div><dt className="text-ink-500">Contact</dt><dd className="font-medium">{club.contactName}</dd></div>
            <div><dt className="text-ink-500">Email</dt><dd><a className="link break-all" href={`mailto:${club.contactEmail}`}>{club.contactEmail}</a></dd></div>
            <div><dt className="text-ink-500">Phone</dt><dd>{club.contactPhone ? <a className="link" href={`tel:${club.contactPhone}`}>{club.contactPhone}</a> : "Not given"}</dd></div>
          </dl>
        ) : (
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div><dt className="text-ink-500">Suburb</dt><dd className="font-medium">{match.coach.locality.name}</dd></div>
            <div><dt className="text-ink-500">Email</dt><dd><a className="link break-all" href={`mailto:${match.coach.user.email}`}>{match.coach.user.email}</a></dd></div>
            <div><dt className="text-ink-500">Phone</dt><dd>{match.coach.phone ? <a className="link" href={`tel:${match.coach.phone}`}>{match.coach.phone}</a> : "Not given"}</dd></div>
          </dl>
        )}
        {!isCoach && (
          <p className="mt-3 text-xs text-ink-500">
            Check the coach&apos;s working-with-children clearance directly with them before they start. This service
            doesn&apos;t hold or verify it.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Messages</h2>
        {match.messages.length === 0 ? (
          <EmptyState title="No messages yet">Say hello and suggest a time to talk.</EmptyState>
        ) : (
          <ol className="space-y-2">
            {match.messages.map((m) => {
              const mine = m.senderId === user.id;
              const fromCoachSide = m.sender.role === "COACH";
              return (
                <li key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${mine ? "bg-brand-700 text-white" : "border border-ink-200 bg-white"}`}>
                    <p className="whitespace-pre-line break-words">{m.body}</p>
                    <p className={`mt-1 text-xs ${mine ? "text-brand-100" : "text-ink-500"}`}>
                      {mine ? "You" : fromCoachSide ? match.coach.firstName : club.name} · {formatDateTime(m.createdAt)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <MessageForm matchId={match.id} />
      </section>
    </div>
  );
}

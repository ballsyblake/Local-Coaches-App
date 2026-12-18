import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { COMPENSATION_LABEL, formatDate, publicCoachName, toDateInput, VACANCY_STATUS_LABEL } from "@/lib/format";
import { isVerifiedCoach } from "@/lib/matching";
import { requireClub } from "@/lib/profiles";
import { sportOptions } from "@/lib/reference-data";
import { SubmitButton } from "@/components/submit-button";
import { BackLink, Badge, EmptyState, PageHeader, VerifyBadge } from "@/components/ui";
import { VacancyForm } from "../vacancy-form";
import { clubExpressInterest, setVacancyStatus } from "../actions";

export const metadata = { title: "Vacancy" };

export default async function ClubVacancyPage({ params }: { params: Promise<{ id: string }> }) {
  const { club } = await requireClub();
  const { id } = await params;
  const vacancy = await prisma.vacancy.findFirst({
    where: { id, clubId: club.id },
    include: {
      locality: true,
      ageGroup: true,
      level: true,
      requiredAccreditation: true,
      interests: {
        orderBy: { createdAt: "desc" },
        include: {
          coach: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              locality: { select: { name: true } },
              accreditations: { select: { status: true } },
            },
          },
        },
      },
      matches: { select: { id: true, coachId: true } },
    },
  });
  if (!vacancy) notFound();
  const options = await sportOptions(club.sportId);

  const matchByCoach = new Map(vacancy.matches.map((m) => [m.coachId, m.id]));
  const clubFlagged = new Set(vacancy.interests.filter((i) => i.side === "CLUB").map((i) => i.coachId));
  const fromCoaches = vacancy.interests.filter((i) => i.side === "COACH");
  const awaitingCoach = vacancy.interests.filter((i) => i.side === "CLUB" && !matchByCoach.has(i.coachId));
  const canAct = club.status === "VERIFIED" && vacancy.status === "OPEN";

  return (
    <div className="space-y-8">
      <div>
        <BackLink href="/club/vacancies">Vacancies</BackLink>
        <PageHeader
          title={vacancy.title}
          description={`${vacancy.ageGroup.name} · ${vacancy.level.name} · ${COMPENSATION_LABEL[vacancy.compensation]} · ${vacancy.locality.name} · starts ${formatDate(vacancy.startDate)}`}
          actions={<Badge tone={vacancy.status === "OPEN" ? "brand" : "neutral"}>{VACANCY_STATUS_LABEL[vacancy.status]}</Badge>}
        />
        <form action={setVacancyStatus} className="flex flex-wrap gap-2">
          <input type="hidden" name="id" value={vacancy.id} />
          {vacancy.status !== "FILLED" && <SubmitButton className="btn-secondary" name="status" value="FILLED">Mark filled</SubmitButton>}
          {vacancy.status !== "CLOSED" && <SubmitButton className="btn-secondary" name="status" value="CLOSED">Close</SubmitButton>}
          {vacancy.status !== "OPEN" && club.status === "VERIFIED" && (
            <SubmitButton className="btn-secondary" name="status" value="OPEN">Reopen</SubmitButton>
          )}
        </form>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Coaches interested in this role</h2>
        {fromCoaches.length === 0 ? (
          <EmptyState title="No interest yet">
            <Link href={`/coaches?vacancy=${vacancy.id}`} className="link">Search for coaches</Link> and flag the ones you like.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-white">
            {fromCoaches.map((i) => {
              const matchId = matchByCoach.get(i.coachId);
              return (
                <li key={i.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Link href={`/coaches/${i.coach.id}?vacancy=${vacancy.id}`} className="font-medium hover:underline">
                      {publicCoachName(i.coach)}
                    </Link>{" "}
                    <VerifyBadge status={isVerifiedCoach(i.coach.accreditations) ? "VERIFIED" : "UNVERIFIED"} />
                    <p className="text-sm text-ink-600">{i.coach.locality.name} · interested {formatDate(i.createdAt)}</p>
                  </div>
                  {matchId ? (
                    <Link href={`/matches/${matchId}`} className="btn-primary">Matched — open</Link>
                  ) : canAct && !clubFlagged.has(i.coachId) ? (
                    <form action={clubExpressInterest}>
                      <input type="hidden" name="coachId" value={i.coachId} />
                      <input type="hidden" name="vacancyId" value={vacancy.id} />
                      <SubmitButton pendingText="Matching…">I&apos;m interested too</SubmitButton>
                    </form>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {awaitingCoach.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Waiting on the coach</h2>
          <p className="text-sm text-ink-600">You&apos;ve flagged these coaches. They&apos;ve been told; you&apos;ll match if they say yes.</p>
          <ul className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-white">
            {awaitingCoach.map((i) => (
              <li key={i.id} className="p-4">
                <Link href={`/coaches/${i.coach.id}?vacancy=${vacancy.id}`} className="font-medium hover:underline">
                  {publicCoachName(i.coach)}
                </Link>
                <span className="text-sm text-ink-600"> · flagged {formatDate(i.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <details className="card">
        <summary className="cursor-pointer font-medium">Edit vacancy</summary>
        <div className="mt-4">
          {club.status === "VERIFIED" ? (
            <VacancyForm
              id={vacancy.id}
              initial={{
                title: vacancy.title,
                ageGroupId: vacancy.ageGroupId,
                levelId: vacancy.levelId,
                compensation: vacancy.compensation,
                requiredAccreditationId: vacancy.requiredAccreditationId ?? "",
                startDate: toDateInput(vacancy.startDate),
                description: vacancy.description ?? "",
              }}
              locality={vacancy.locality}
              ageGroups={options.ageGroups}
              levels={options.competitionLevels}
              ladders={options.accreditationTypes}
            />
          ) : (
            <p className="text-sm text-ink-600">Editing needs a verified club.</p>
          )}
        </div>
      </details>
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { distanceKm } from "@/lib/geo";
import { COMPENSATION_LABEL, formatDate } from "@/lib/format";
import { meetsRequirement } from "@/lib/matching";
import { requireCoachProfile } from "@/lib/profiles";
import { SubmitButton } from "@/components/submit-button";
import { BackLink, Badge, Notice, PageHeader, VerifyBadge } from "@/components/ui";
import { coachExpressInterest, coachWithdrawInterest } from "../actions";

export const metadata = { title: "Vacancy" };

export default async function VacancyPage({ params }: { params: Promise<{ id: string }> }) {
  const { profile } = await requireCoachProfile();
  const { id } = await params;
  // Same visibility as search: a verified club's vacancy. A closed one stays
  // readable to a coach already involved with it, so a link in an email works.
  const vacancy = await prisma.vacancy.findFirst({
    where: {
      id,
      club: { status: "VERIFIED" },
      OR: [{ status: "OPEN" }, { interests: { some: { coachId: profile.id } } }],
    },
    include: {
      club: { select: { name: true, about: true, status: true, locality: { select: { name: true } } } },
      locality: true,
      ageGroup: true,
      level: true,
      requiredAccreditation: { include: { type: true } },
      interests: { where: { coachId: profile.id } },
      matches: { where: { coachId: profile.id }, select: { id: true } },
    },
  });
  if (!vacancy) notFound();

  const [coachLocality, held] = await Promise.all([
    prisma.locality.findUniqueOrThrow({ where: { id: profile.localityId } }),
    prisma.coachAccreditation.findMany({
      where: { coachId: profile.id },
      select: { status: true, level: { select: { typeId: true, rank: true } } },
    }),
  ]);
  const eligible = meetsRequirement(
    held.map((h) => ({ typeId: h.level.typeId, rank: h.level.rank, status: h.status })),
    vacancy.requiredAccreditation,
  );
  const mine = vacancy.interests.find((i) => i.side === "COACH");
  const theirs = vacancy.interests.find((i) => i.side === "CLUB");
  const match = vacancy.matches[0];

  return (
    <div className="space-y-6">
      <div>
        <BackLink href="/vacancies">Vacancies</BackLink>
        <PageHeader title={vacancy.title} description={<>{vacancy.club.name} <VerifyBadge status={vacancy.club.status} /></>} />
      </div>

      {match ? (
        <Notice tone="green">
          You&apos;ve matched with this club. <Link href={`/matches/${match.id}`} className="link">See contact details and message them</Link>.
        </Notice>
      ) : theirs ? (
        <Notice tone="brand">This club is interested in you for this role. Say you&apos;re interested too and you&apos;ll be matched.</Notice>
      ) : null}

      <dl className="card grid gap-4 text-sm sm:grid-cols-2">
        <div><dt className="text-ink-500">Age group</dt><dd className="font-medium">{vacancy.ageGroup.name}</dd></div>
        <div><dt className="text-ink-500">Level</dt><dd className="font-medium">{vacancy.level.name}</dd></div>
        <div><dt className="text-ink-500">Paid or volunteer</dt><dd className="font-medium">{COMPENSATION_LABEL[vacancy.compensation]}</dd></div>
        <div><dt className="text-ink-500">Starts</dt><dd className="font-medium">{formatDate(vacancy.startDate)}</dd></div>
        <div>
          <dt className="text-ink-500">Location</dt>
          <dd className="font-medium">{vacancy.locality.name} · {Math.round(distanceKm(coachLocality, vacancy.locality))} km from you</dd>
        </div>
        <div>
          <dt className="text-ink-500">Minimum qualification</dt>
          <dd className="font-medium">
            {vacancy.requiredAccreditation ? (
              <>
                {vacancy.requiredAccreditation.name} or higher{" "}
                <Badge tone={eligible ? "green" : "amber"}>{eligible ? "You hold this" : "Not on your verified record"}</Badge>
              </>
            ) : (
              "None"
            )}
          </dd>
        </div>
        {vacancy.description && (
          <div className="sm:col-span-2">
            <dt className="text-ink-500">About the role</dt>
            <dd className="mt-1 whitespace-pre-line">{vacancy.description}</dd>
          </div>
        )}
        {vacancy.club.about && (
          <div className="sm:col-span-2">
            <dt className="text-ink-500">About the club</dt>
            <dd className="mt-1 whitespace-pre-line">{vacancy.club.about}</dd>
          </div>
        )}
      </dl>

      {!match && vacancy.status === "OPEN" && (
        <div className="flex flex-wrap items-center gap-3">
          {mine ? (
            <>
              <Badge tone="brand">You&apos;re interested · {formatDate(mine.createdAt)}</Badge>
              <form action={coachWithdrawInterest}>
                <input type="hidden" name="vacancyId" value={vacancy.id} />
                <SubmitButton className="btn-secondary" pendingText="Withdrawing…">Withdraw interest</SubmitButton>
              </form>
            </>
          ) : (
            <form action={coachExpressInterest}>
              <input type="hidden" name="vacancyId" value={vacancy.id} />
              <SubmitButton pendingText="Sending…">I&apos;m interested</SubmitButton>
            </form>
          )}
          <p className="w-full text-xs text-ink-500">
            The club sees your first name, initial, suburb and qualifications. Your email and phone are shared only if you match.
          </p>
        </div>
      )}
      {!match && vacancy.status !== "OPEN" && <Notice tone="amber">This vacancy is no longer open.</Notice>}
    </div>
  );
}

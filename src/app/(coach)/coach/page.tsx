import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { isVerifiedCoach } from "@/lib/matching";
import { requireCoachProfile } from "@/lib/profiles";
import { EmptyState, Notice, PageHeader, Stat, VerifyBadge } from "@/components/ui";

export const metadata = { title: "Home" };

export default async function CoachHome() {
  const { profile } = await requireCoachProfile();
  const [accreditations, interests, matches] = await Promise.all([
    prisma.coachAccreditation.findMany({ where: { coachId: profile.id }, select: { status: true } }),
    prisma.interest.findMany({
      where: { coachId: profile.id },
      include: { vacancy: { select: { id: true, title: true, status: true, club: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.match.count({ where: { coachId: profile.id } }),
  ]);
  const matchedVacancies = new Set(
    (await prisma.match.findMany({ where: { coachId: profile.id }, select: { vacancyId: true } })).map((m) => m.vacancyId),
  );
  const clubsInterested = interests.filter((i) => i.side === "CLUB" && !matchedVacancies.has(i.vacancyId) && i.vacancy.status === "OPEN");
  const mine = interests.filter((i) => i.side === "COACH" && !matchedVacancies.has(i.vacancyId));
  const verified = isVerifiedCoach(accreditations);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hi ${profile.firstName}`}
        actions={<VerifyBadge status={verified ? "VERIFIED" : accreditations.some((a) => a.status === "PENDING") ? "PENDING" : "UNVERIFIED"} />}
      />
      {!verified && (
        <Notice tone="amber">
          {accreditations.length === 0 ? (
            <>Add your qualifications so clubs can see you&apos;re verified. <Link href="/coach/profile#accreditations" className="link">Add one</Link></>
          ) : (
            "Your qualifications are waiting for our team to check them. Clubs can already see your profile, marked unverified."
          )}
        </Notice>
      )}
      {!profile.visible && <Notice tone="brand">You&apos;re hidden from club searches. Change this on your profile.</Notice>}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Clubs interested in you" value={clubsInterested.length} />
        <Stat label="Your pending interest" value={mine.length} />
        <Stat label="Matches" value={matches} href="/matches" />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Clubs interested in you</h2>
        {clubsInterested.length === 0 ? (
          <EmptyState title="Nothing yet">When a club flags you for a role, it appears here and we email you.</EmptyState>
        ) : (
          <ul className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-white">
            {clubsInterested.map((i) => (
              <li key={i.id}>
                <Link href={`/vacancies/${i.vacancy.id}`} className="block p-4 hover:bg-ink-50">
                  <p className="font-medium">{i.vacancy.title}</p>
                  <p className="text-sm text-ink-600">{i.vacancy.club.name} · {formatDate(i.createdAt)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Roles you&apos;re interested in</h2>
          <Link href="/vacancies" className="link text-sm">Browse vacancies</Link>
        </div>
        {mine.length === 0 ? (
          <EmptyState title="None yet" />
        ) : (
          <ul className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-white">
            {mine.map((i) => (
              <li key={i.id}>
                <Link href={`/vacancies/${i.vacancy.id}`} className="block p-4 hover:bg-ink-50">
                  <p className="font-medium">{i.vacancy.title}</p>
                  <p className="text-sm text-ink-600">
                    {i.vacancy.club.name} · {i.vacancy.status === "OPEN" ? "waiting on the club" : "no longer open"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

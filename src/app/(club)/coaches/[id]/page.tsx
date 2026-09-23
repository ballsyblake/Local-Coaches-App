import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { distanceKm } from "@/lib/geo";
import { publicCoachName } from "@/lib/format";
import { isVerifiedCoach } from "@/lib/matching";
import { param, type Params } from "@/lib/params";
import { requireClub } from "@/lib/profiles";
import { SubmitButton } from "@/components/submit-button";
import { BackLink, Badge, Notice, PageHeader, VerifyBadge } from "@/components/ui";
import { clubExpressInterest } from "../../club/vacancies/actions";

export const metadata = { title: "Coach" };

export default async function CoachPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Params>;
}) {
  const { club } = await requireClub();
  const { id } = await params;
  const sp = await searchParams;

  // Visible coaches, plus a hidden one who came to one of this club's
  // vacancies first — they chose to be seen by this club.
  const coach = await prisma.coachProfile.findFirst({
    where: {
      id,
      user: { active: true },
      OR: [{ visible: true }, { interests: { some: { side: "COACH", vacancy: { clubId: club.id } } } }],
    },
    // No phone, no email: contact details are read on the match page only.
    select: {
      id: true,
      firstName: true,
      lastName: true,
      travelRadiusKm: true,
      experienceYears: true,
      experienceSummary: true,
      availability: true,
      bio: true,
      locality: true,
      preferredAgeGroups: { select: { ageGroup: true } },
      preferredLevels: { select: { level: true } },
      accreditations: {
        where: { status: { not: "REJECTED" } },
        select: { id: true, status: true, level: { select: { name: true, rank: true, type: { select: { name: true } } } } },
        orderBy: { level: { rank: "desc" } },
      },
      interests: { where: { vacancy: { clubId: club.id } }, select: { vacancyId: true, side: true } },
      matches: { where: { vacancy: { clubId: club.id } }, select: { id: true, vacancyId: true, vacancy: { select: { title: true } } } },
    },
  });
  if (!coach) notFound();

  const [clubLocality, openVacancies] = await Promise.all([
    prisma.locality.findUniqueOrThrow({ where: { id: club.localityId } }),
    prisma.vacancy.findMany({ where: { clubId: club.id, status: "OPEN" }, select: { id: true, title: true } }),
  ]);
  const flagged = new Set(coach.interests.filter((i) => i.side === "CLUB").map((i) => i.vacancyId));
  const coachAsked = new Set(coach.interests.filter((i) => i.side === "COACH").map((i) => i.vacancyId));
  const matched = new Set(coach.matches.map((m) => m.vacancyId));
  const available = openVacancies.filter((v) => !flagged.has(v.id) && !matched.has(v.id));
  const preselect = param(sp, "vacancy");
  const verified = isVerifiedCoach(coach.accreditations);

  return (
    <div className="space-y-6">
      <div>
        <BackLink href="/coaches">Coaches</BackLink>
        <PageHeader
          title={publicCoachName(coach)}
          description={`${coach.locality.name} · ${Math.round(distanceKm(clubLocality, coach.locality))} km from the club · travels up to ${coach.travelRadiusKm} km`}
          actions={<VerifyBadge status={verified ? "VERIFIED" : "UNVERIFIED"} />}
        />
      </div>

      {coach.matches.map((m) => (
        <Notice key={m.id} tone="green">
          Matched for {m.vacancy.title}. <Link href={`/matches/${m.id}`} className="link">Contact details and messages</Link>
        </Notice>
      ))}

      <section className="card space-y-4 text-sm">
        <div>
          <h2 className="font-semibold">Qualifications</h2>
          {coach.accreditations.length === 0 ? (
            <p className="text-ink-600">None added yet.</p>
          ) : (
            <ul className="mt-2 space-y-1">
              {coach.accreditations.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2">
                  {a.level.name} <span className="text-ink-500">· {a.level.type.name}</span>
                  <VerifyBadge status={a.status === "VERIFIED" ? "VERIFIED" : "PENDING"} />
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h2 className="font-semibold">Age groups</h2>
            <p className="text-ink-700">{coach.preferredAgeGroups.map((g) => g.ageGroup.name).join(", ") || "Any"}</p>
          </div>
          <div>
            <h2 className="font-semibold">Levels</h2>
            <p className="text-ink-700">{coach.preferredLevels.map((l) => l.level.name).join(", ") || "Any"}</p>
          </div>
          {coach.experienceYears != null && (
            <div>
              <h2 className="font-semibold">Coaching for</h2>
              <p className="text-ink-700">{coach.experienceYears} years</p>
            </div>
          )}
          {coach.availability && (
            <div>
              <h2 className="font-semibold">Availability</h2>
              <p className="text-ink-700">{coach.availability}</p>
            </div>
          )}
        </div>
        {coach.experienceSummary && (
          <div>
            <h2 className="font-semibold">Experience</h2>
            <p className="whitespace-pre-line text-ink-700">{coach.experienceSummary}</p>
          </div>
        )}
        {coach.bio && (
          <div>
            <h2 className="font-semibold">About</h2>
            <p className="whitespace-pre-line text-ink-700">{coach.bio}</p>
          </div>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Interested in this coach?</h2>
        {club.status !== "VERIFIED" ? (
          <p className="text-sm text-ink-600">Expressing interest opens once your club is verified.</p>
        ) : available.length === 0 ? (
          <p className="text-sm text-ink-600">
            {openVacancies.length === 0 ? (
              <>Post a vacancy first: interest is always for a specific role. <Link href="/club/vacancies/new" className="link">Post a vacancy</Link></>
            ) : (
              "You've already flagged this coach for every open vacancy."
            )}
          </p>
        ) : (
          <form action={clubExpressInterest} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <input type="hidden" name="coachId" value={coach.id} />
            <div className="flex-1">
              <label className="label" htmlFor="vacancyId">For which vacancy?</label>
              <select id="vacancyId" name="vacancyId" className="input" defaultValue={available.some((v) => v.id === preselect) ? preselect : available[0].id}>
                {available.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title}{coachAsked.has(v.id) ? " (coach is interested)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <SubmitButton pendingText="Sending…">I&apos;m interested</SubmitButton>
          </form>
        )}
        {flagged.size > 0 && (
          <div className="flex flex-wrap gap-2">
            {openVacancies.filter((v) => flagged.has(v.id) && !matched.has(v.id)).map((v) => (
              <Badge key={v.id} tone="neutral">Flagged for {v.title}, waiting on the coach</Badge>
            ))}
          </div>
        )}
        <p className="text-xs text-ink-500">The coach is told a club is interested. Contact details are shared only if they say yes.</p>
      </section>
    </div>
  );
}

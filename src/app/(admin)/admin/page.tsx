import { prisma } from "@/lib/db";
import { formatDate, fullName, localityLabel } from "@/lib/format";
import { EmptyState, PageHeader, Stat } from "@/components/ui";
import { reviewAccreditation, reviewClub } from "./actions";
import { ReviewForm } from "./review-form";

export const metadata = { title: "Verification" };

export default async function AdminQueuePage() {
  const [clubs, accreditations, verifiedClubs, verifiedAccreditations] = await Promise.all([
    prisma.club.findMany({
      where: { status: "PENDING" },
      include: { locality: true, levels: { include: { level: true } }, members: { include: { user: { select: { email: true } } } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.coachAccreditation.findMany({
      where: { status: "PENDING" },
      include: {
        level: { include: { type: true } },
        evidence: true,
        coach: { select: { firstName: true, lastName: true, locality: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.club.count({ where: { status: "VERIFIED" } }),
    prisma.coachAccreditation.count({ where: { status: "VERIFIED" } }),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader title="Verification queue" description="Oldest first. Every decision is logged and emailed to the person it's about." />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Clubs waiting" value={clubs.length} />
        <Stat label="Qualifications waiting" value={accreditations.length} />
        <Stat label="Verified clubs" value={verifiedClubs} />
        <Stat label="Verified qualifications" value={verifiedAccreditations} />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Clubs</h2>
        {clubs.length === 0 ? (
          <EmptyState title="No clubs waiting" />
        ) : (
          <ul className="space-y-3">
            {clubs.map((c) => (
              <li key={c.id} className="card flex flex-col gap-4 sm:flex-row sm:justify-between">
                <div className="space-y-1 text-sm">
                  <p className="text-base font-semibold">{c.name}</p>
                  <p className="text-ink-700">{localityLabel(c.locality)}</p>
                  <p className="text-ink-700">{c.levels.map((l) => l.level.name).join(", ") || "No levels given"}</p>
                  <p className="text-ink-700">
                    Contact: {c.contactName} · {c.contactEmail}{c.contactPhone && ` · ${c.contactPhone}`}
                  </p>
                  <p className="text-ink-500">Registered by {c.members.map((m) => m.user.email).join(", ")} · {formatDate(c.createdAt)}</p>
                  {c.about && <p className="whitespace-pre-line text-ink-600">{c.about}</p>}
                </div>
                <ReviewForm id={c.id} action={reviewClub} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Qualifications</h2>
        {accreditations.length === 0 ? (
          <EmptyState title="No qualifications waiting" />
        ) : (
          <ul className="space-y-3">
            {accreditations.map((a) => (
              <li key={a.id} className="card flex flex-col gap-4 sm:flex-row sm:justify-between">
                <div className="space-y-1 text-sm">
                  <p className="text-base font-semibold">
                    {a.level.name} <span className="font-normal text-ink-500">· {a.level.type.name}</span>
                  </p>
                  <p className="text-ink-700">{fullName(a.coach)} · {a.coach.locality.name}</p>
                  <p className="text-ink-700">
                    {a.reference ? `Ref ${a.reference}` : "No reference"}
                    {a.awardedOn && ` · awarded ${formatDate(a.awardedOn)}`}
                  </p>
                  <p>
                    {a.evidence ? (
                      <a href={`/api/files/${a.evidence.id}`} target="_blank" rel="noreferrer" className="link">
                        View evidence ({a.evidence.filename})
                      </a>
                    ) : (
                      <span className="text-amber-700">No evidence uploaded</span>
                    )}
                  </p>
                  <p className="text-ink-500">Submitted {formatDate(a.createdAt)}</p>
                </div>
                <ReviewForm id={a.id} action={reviewAccreditation} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

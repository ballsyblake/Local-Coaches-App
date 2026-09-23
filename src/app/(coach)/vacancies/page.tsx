import Link from "next/link";
import { prisma } from "@/lib/db";
import { COMPENSATION_LABEL, formatDate } from "@/lib/format";
import { intParam, param, type Params } from "@/lib/params";
import { requireCoachProfile } from "@/lib/profiles";
import { sportOptions } from "@/lib/reference-data";
import { searchVacancies } from "@/lib/search";
import { Badge, EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Vacancies" };

export default async function VacancySearchPage({ searchParams }: { searchParams: Promise<Params> }) {
  const { profile } = await requireCoachProfile();
  const sp = await searchParams;
  const [locality, options, held, interests] = await Promise.all([
    prisma.locality.findUniqueOrThrow({ where: { id: profile.localityId } }),
    sportOptions(profile.sportId),
    prisma.coachAccreditation.findMany({
      where: { coachId: profile.id },
      select: { status: true, level: { select: { typeId: true, rank: true } } },
    }),
    prisma.interest.findMany({ where: { coachId: profile.id }, select: { vacancyId: true, side: true } }),
  ]);

  const radiusKm = intParam(sp, "radius", profile.travelRadiusKm, 1, 300);
  const comp = param(sp, "pay");
  const filters = {
    origin: locality,
    radiusKm,
    ageGroupId: param(sp, "age"),
    levelId: param(sp, "level"),
    compensation: comp === "PAID" || comp === "VOLUNTEER" ? comp : undefined,
    eligibleOnly: param(sp, "eligible") === "1",
  } as const;
  const results = await searchVacancies(
    filters,
    held.map((h) => ({ typeId: h.level.typeId, rank: h.level.rank, status: h.status })),
  );
  const mine = new Set(interests.filter((i) => i.side === "COACH").map((i) => i.vacancyId));
  const theirs = new Set(interests.filter((i) => i.side === "CLUB").map((i) => i.vacancyId));

  return (
    <div>
      <PageHeader title="Vacancies" description={`Open roles within ${radiusKm} km of ${locality.name}.`} />
      <form className="card mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5" method="get">
        <div>
          <label className="label" htmlFor="radius">Within (km)</label>
          <input id="radius" name="radius" type="number" min={1} max={300} defaultValue={radiusKm} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="age">Age group</label>
          <select id="age" name="age" defaultValue={filters.ageGroupId ?? ""} className="input">
            <option value="">Any</option>
            {options.ageGroups.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="level">Level</label>
          <select id="level" name="level" defaultValue={filters.levelId ?? ""} className="input">
            <option value="">Any</option>
            {options.competitionLevels.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="pay">Paid or volunteer</label>
          <select id="pay" name="pay" defaultValue={comp ?? ""} className="input">
            <option value="">Either</option>
            <option value="PAID">Paid</option>
            <option value="VOLUNTEER">Volunteer</option>
          </select>
        </div>
        <div className="flex flex-col justify-end gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="eligible" value="1" defaultChecked={filters.eligibleOnly} />
            I hold the required qualification
          </label>
          <button className="btn-primary">Search</button>
        </div>
      </form>

      {results.length === 0 ? (
        <EmptyState title="No open vacancies match">Try a bigger radius or fewer filters.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {results.map((r) => (
            <li key={r.id}>
              <Link href={`/vacancies/${r.id}`} className="card block hover:border-brand-300">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-semibold">{r.title}</p>
                    <p className="text-sm text-ink-700">{r.club.name}</p>
                    <p className="mt-1 text-sm text-ink-600">
                      {r.ageGroup.name} · {r.level.name} · {COMPENSATION_LABEL[r.compensation]} · starts {formatDate(r.startDate)}
                    </p>
                    <p className="text-sm text-ink-600">{r.locality.name} · {Math.round(r.distanceKm)} km away</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {r.requiredAccreditation && (
                      <Badge tone={r.eligible ? "green" : "neutral"}>
                        {r.requiredAccreditation.name}+ {r.eligible ? "· you hold this" : "required"}
                      </Badge>
                    )}
                    {theirs.has(r.id) && <Badge tone="brand">Club is interested in you</Badge>}
                    {mine.has(r.id) && <Badge tone="neutral">You&apos;re interested</Badge>}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

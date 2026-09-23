import Link from "next/link";
import { prisma } from "@/lib/db";
import { publicCoachName } from "@/lib/format";
import { intParam, param, type Params } from "@/lib/params";
import { requireClub } from "@/lib/profiles";
import { sportOptions } from "@/lib/reference-data";
import { searchCoaches } from "@/lib/search";
import { Badge, EmptyState, Notice, PageHeader, VerifyBadge } from "@/components/ui";

export const metadata = { title: "Coaches" };

export default async function CoachSearchPage({ searchParams }: { searchParams: Promise<Params> }) {
  const { club } = await requireClub();
  const sp = await searchParams;

  // Searching "for" a vacancy starts from its location and requirements.
  const vacancyId = param(sp, "vacancy");
  const vacancy = vacancyId
    ? await prisma.vacancy.findFirst({ where: { id: vacancyId, clubId: club.id }, include: { locality: true } })
    : null;
  const [clubLocality, options, openVacancies] = await Promise.all([
    prisma.locality.findUniqueOrThrow({ where: { id: club.localityId } }),
    sportOptions(club.sportId),
    prisma.vacancy.findMany({ where: { clubId: club.id, status: "OPEN" }, select: { id: true, title: true } }),
  ]);
  const origin = vacancy?.locality ?? clubLocality;

  const filters = {
    origin,
    radiusKm: intParam(sp, "radius", 30, 1, 300),
    ageGroupId: param(sp, "age") ?? (vacancy && !("age" in sp) ? vacancy.ageGroupId : undefined),
    levelId: param(sp, "level") ?? (vacancy && !("level" in sp) ? vacancy.levelId : undefined),
    accreditationLevelId:
      param(sp, "acc") ?? (vacancy && !("acc" in sp) ? (vacancy.requiredAccreditationId ?? undefined) : undefined),
    verifiedOnly: param(sp, "verified") === "1",
  };
  const results = await searchCoaches(filters);

  return (
    <div>
      <PageHeader
        title="Coaches"
        description={`Coaches within ${filters.radiusKm} km of ${origin.name} who will travel that far.`}
      />
      {club.status !== "VERIFIED" && (
        <div className="mb-4">
          <Notice tone="amber">You can browse coaches now. Expressing interest opens once your club is verified.</Notice>
        </div>
      )}
      <form className="card mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" method="get">
        <div>
          <label className="label" htmlFor="vacancy">For vacancy</label>
          <select id="vacancy" name="vacancy" defaultValue={vacancy?.id ?? ""} className="input">
            <option value="">Any (from the club&apos;s suburb)</option>
            {openVacancies.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="radius">Within (km)</label>
          <input id="radius" name="radius" type="number" min={1} max={300} defaultValue={filters.radiusKm} className="input" />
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
          <label className="label" htmlFor="acc">Minimum qualification (verified)</label>
          <select id="acc" name="acc" defaultValue={filters.accreditationLevelId ?? ""} className="input">
            <option value="">Any</option>
            {options.accreditationTypes.map((t) => (
              <optgroup key={t.id} label={t.name}>
                {t.levels.map((l) => <option key={l.id} value={l.id}>{l.name} or higher</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="flex flex-col justify-end gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="verified" value="1" defaultChecked={filters.verifiedOnly} />
            Verified coaches only
          </label>
          <button className="btn-primary">Search</button>
        </div>
      </form>

      {results.length === 0 ? (
        <EmptyState title="No coaches match">Try a bigger radius or fewer filters.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {results.map((c) => (
            <li key={c.id}>
              <Link href={`/coaches/${c.id}${vacancy ? `?vacancy=${vacancy.id}` : ""}`} className="card block hover:border-brand-300">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-semibold">
                      {publicCoachName(c)} <VerifyBadge status={c.verified ? "VERIFIED" : "UNVERIFIED"} />
                    </p>
                    <p className="text-sm text-ink-600">
                      {c.locality.name} · {Math.round(c.distanceKm)} km away
                      {c.experienceYears != null && ` · ${c.experienceYears} yrs coaching`}
                    </p>
                    <p className="text-sm text-ink-600">
                      {c.preferredAgeGroups
                        .map((g) => g.ageGroup)
                        .sort((a, b) => a.sortOrder - b.sortOrder)
                        .map((g) => g.name)
                        .join(", ") || "No age-group preference"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {c.accreditations.map((a) => (
                      <Badge key={a.level.name} tone={a.status === "VERIFIED" ? "green" : "amber"}>
                        {a.level.name}{a.status === "VERIFIED" ? "" : " (unverified)"}
                      </Badge>
                    ))}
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

import Link from "next/link";
import { prisma } from "@/lib/db";
import { COMPENSATION_LABEL, formatDate, VACANCY_STATUS_LABEL } from "@/lib/format";
import { requireClub } from "@/lib/profiles";
import { Badge, EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Vacancies" };

export default async function ClubVacanciesPage() {
  const { club } = await requireClub();
  const vacancies = await prisma.vacancy.findMany({
    where: { clubId: club.id },
    include: {
      ageGroup: true,
      level: true,
      _count: { select: { interests: { where: { side: "COACH" } }, matches: true } },
    },
    orderBy: [{ status: "asc" }, { startDate: "asc" }],
  });

  return (
    <div>
      <PageHeader
        title="Vacancies"
        actions={
          club.status === "VERIFIED" ? (
            <Link href="/club/vacancies/new" className="btn-primary">Post a vacancy</Link>
          ) : (
            <Badge tone="amber">Posting opens once your club is verified</Badge>
          )
        }
      />
      {vacancies.length === 0 ? (
        <EmptyState title="No vacancies yet" />
      ) : (
        <ul className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-white">
          {vacancies.map((vac) => (
            <li key={vac.id}>
              <Link href={`/club/vacancies/${vac.id}`} className="flex flex-col gap-1 p-4 hover:bg-ink-50 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium">{vac.title}</p>
                  <p className="text-sm text-ink-600">
                    {vac.ageGroup.name} · {vac.level.name} · {COMPENSATION_LABEL[vac.compensation]} · starts {formatDate(vac.startDate)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge tone={vac.status === "OPEN" ? "brand" : "neutral"}>{VACANCY_STATUS_LABEL[vac.status]}</Badge>
                  <span className="text-ink-600">{vac._count.interests} interested · {vac._count.matches} matched</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

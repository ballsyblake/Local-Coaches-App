import { prisma } from "@/lib/db";
import { requireClub } from "@/lib/profiles";
import { sportOptions } from "@/lib/reference-data";
import { BackLink, Notice, PageHeader } from "@/components/ui";
import { VacancyForm } from "../vacancy-form";

export const metadata = { title: "Post a vacancy" };

export default async function NewVacancyPage() {
  const { club } = await requireClub();
  if (club.status !== "VERIFIED") {
    return (
      <div>
        <BackLink href="/club/vacancies">Vacancies</BackLink>
        <PageHeader title="Post a vacancy" />
        <Notice tone="amber">Your club must be verified before it can post vacancies. We&apos;ll email you once it is.</Notice>
      </div>
    );
  }
  const [options, locality] = await Promise.all([
    sportOptions(club.sportId),
    prisma.locality.findUnique({ where: { id: club.localityId } }),
  ]);
  return (
    <div>
      <BackLink href="/club/vacancies">Vacancies</BackLink>
      <PageHeader title="Post a vacancy" />
      <div className="card">
        <VacancyForm
          initial={{}}
          locality={locality}
          ageGroups={options.ageGroups}
          levels={options.competitionLevels}
          ladders={options.accreditationTypes}
        />
      </div>
    </div>
  );
}

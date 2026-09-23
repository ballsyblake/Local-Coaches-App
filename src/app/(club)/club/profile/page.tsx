import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { clubForUser } from "@/lib/profiles";
import { defaultSport, sportOptions } from "@/lib/reference-data";
import { Notice, PageHeader, VerifyBadge } from "@/components/ui";
import { ClubForm } from "./club-form";

export const metadata = { title: "Club profile" };

export default async function ClubProfilePage() {
  const user = await requireRole("CLUB_ADMIN");
  const found = await clubForUser(user.id);
  const club = found
    ? await prisma.club.findUnique({ where: { id: found.id }, include: { locality: true, levels: true } })
    : null;
  const options = await sportOptions(club?.sportId ?? (await defaultSport()).id);

  const initial: Record<string, string | string[]> = club
    ? {
        name: club.name,
        about: club.about ?? "",
        contactName: club.contactName,
        contactEmail: club.contactEmail,
        contactPhone: club.contactPhone ?? "",
        levelIds: club.levels.map((l) => l.levelId),
      }
    : { contactEmail: user.email };

  return (
    <div className="space-y-6">
      <PageHeader
        title={club ? club.name : "Register your club"}
        description={club ? undefined : "Our team verifies every club before it can post vacancies or contact coaches."}
        actions={club && <VerifyBadge status={club.status} />}
      />
      {club?.status === "PENDING" && (
        <Notice tone="amber">
          Awaiting verification. Until then you can browse coaches, but you can&apos;t post vacancies or express interest.
        </Notice>
      )}
      {club?.status === "REJECTED" && (
        <Notice tone="red">
          We couldn&apos;t verify this club{club.reviewNote ? `: ${club.reviewNote}` : "."} Update the details below and it
          will be reviewed again.
        </Notice>
      )}
      <section className="card">
        <ClubForm isNew={!club} initial={initial} locality={club?.locality ?? null} levels={options.competitionLevels} />
      </section>
    </div>
  );
}

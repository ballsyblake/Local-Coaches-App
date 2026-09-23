import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { defaultSport, sportOptions } from "@/lib/reference-data";
import { EmptyState, Notice, PageHeader, VerifyBadge } from "@/components/ui";
import { CoachProfileForm } from "./profile-form";
import { AccreditationForm } from "./accreditation-form";
import { removeAccreditation } from "./actions";

export const metadata = { title: "Your profile" };

export default async function CoachProfilePage({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const user = await requireRole("COACH");
  const { created } = await searchParams;
  const profile = await prisma.coachProfile.findUnique({
    where: { userId: user.id },
    include: {
      locality: true,
      preferredAgeGroups: true,
      preferredLevels: true,
      accreditations: {
        include: { level: { include: { type: true } }, evidence: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  const options = await sportOptions(profile?.sportId ?? (await defaultSport()).id);

  const initial: Record<string, string | string[]> = profile
    ? {
        firstName: profile.firstName,
        lastName: profile.lastName,
        phone: profile.phone ?? "",
        travelRadiusKm: String(profile.travelRadiusKm),
        experienceYears: profile.experienceYears?.toString() ?? "",
        experienceSummary: profile.experienceSummary ?? "",
        availability: profile.availability ?? "",
        bio: profile.bio ?? "",
        visible: profile.visible ? "on" : "",
        ageGroupIds: profile.preferredAgeGroups.map((g) => g.ageGroupId),
        levelIds: profile.preferredLevels.map((l) => l.levelId),
      }
    : {};

  return (
    <div className="space-y-8">
      <PageHeader
        title={profile ? "Your profile" : "Create your coaching profile"}
        description="Clubs see your first name and initial, suburb, qualifications and preferences. Contact details stay hidden until you match."
      />
      {created && <Notice tone="green">Profile created. Now add your qualifications so our team can verify them.</Notice>}

      <section className="card">
        <CoachProfileForm
          isNew={!profile}
          initial={initial}
          locality={profile?.locality ?? null}
          ageGroups={options.ageGroups}
          levels={options.competitionLevels}
        />
      </section>

      {profile && (
        <section id="accreditations" className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold">Qualifications</h2>
            <p className="text-sm text-ink-600">
              Verified qualifications are what clubs filter on. Each one is checked by a person against the evidence you upload.
            </p>
          </div>
          {profile.accreditations.length === 0 ? (
            <EmptyState title="No qualifications yet">Add one below to get verified.</EmptyState>
          ) : (
            <ul className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-white">
              {profile.accreditations.map((a) => (
                <li key={a.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium">
                      {a.level.name} <span className="text-sm font-normal text-ink-500">· {a.level.type.name}</span>
                    </p>
                    <p className="text-sm text-ink-600">
                      {[a.reference, a.awardedOn && `Awarded ${formatDate(a.awardedOn)}`].filter(Boolean).join(" · ") || "No details"}
                      {a.evidence && (
                        <>
                          {" · "}
                          <a href={`/api/files/${a.evidence.id}`} className="link" target="_blank" rel="noreferrer">
                            {a.evidence.filename}
                          </a>
                        </>
                      )}
                    </p>
                    {a.status === "REJECTED" && a.reviewNote && <p className="mt-1 text-sm text-red-700">{a.reviewNote}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <VerifyBadge status={a.status} />
                    <form action={removeAccreditation}>
                      <input type="hidden" name="id" value={a.id} />
                      <button className="text-sm text-ink-500 hover:text-red-700">Remove</button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="card">
            <h3 className="mb-4 font-medium">Add a qualification</h3>
            <AccreditationForm ladders={options.accreditationTypes} />
          </div>
        </section>
      )}
    </div>
  );
}

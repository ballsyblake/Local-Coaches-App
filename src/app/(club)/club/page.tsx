import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate, publicCoachName } from "@/lib/format";
import { requireClub } from "@/lib/profiles";
import { EmptyState, Notice, PageHeader, Stat, VerifyBadge } from "@/components/ui";

export const metadata = { title: "Home" };

export default async function ClubHome({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const { club } = await requireClub();
  const { created } = await searchParams;
  const [open, incoming, matches] = await Promise.all([
    prisma.vacancy.count({ where: { clubId: club.id, status: "OPEN" } }),
    prisma.interest.findMany({
      where: { side: "COACH", vacancy: { clubId: club.id, status: "OPEN" } },
      include: {
        coach: { select: { id: true, firstName: true, lastName: true } },
        vacancy: { select: { id: true, title: true, matches: { select: { coachId: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.match.count({ where: { vacancy: { clubId: club.id } } }),
  ]);
  const unanswered = incoming.filter((i) => !i.vacancy.matches.some((m) => m.coachId === i.coachId));

  return (
    <div className="space-y-6">
      <PageHeader title={club.name} actions={<VerifyBadge status={club.status} />} />
      {created && <Notice tone="green">Club registered. Our team will verify it; we&apos;ll email you when that&apos;s done.</Notice>}
      {club.status === "PENDING" && !created && (
        <Notice tone="amber">Awaiting verification. You can browse coaches; posting and expressing interest open once verified.</Notice>
      )}
      {club.status === "REJECTED" && (
        <Notice tone="red">
          We couldn&apos;t verify this club. <Link href="/club/profile" className="link">Update your details</Link> to be reviewed again.
        </Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Open vacancies" value={open} href="/club/vacancies" />
        <Stat label="Coaches waiting on you" value={unanswered.length} />
        <Stat label="Matches" value={matches} href="/matches" />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Coaches interested in your roles</h2>
        {unanswered.length === 0 ? (
          <EmptyState title="Nothing waiting">
            <Link href="/coaches" className="link">Search for coaches</Link>
          </EmptyState>
        ) : (
          <ul className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-white">
            {unanswered.map((i) => (
              <li key={i.id}>
                <Link href={`/coaches/${i.coach.id}?vacancy=${i.vacancy.id}`} className="block p-4 hover:bg-ink-50">
                  <p className="font-medium">{publicCoachName(i.coach)}</p>
                  <p className="text-sm text-ink-600">{i.vacancy.title} · {formatDate(i.createdAt)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

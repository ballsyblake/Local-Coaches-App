import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, fullName } from "@/lib/format";
import { matchScope } from "@/lib/matches";
import { EmptyState, PageHeader } from "@/components/ui";

export const metadata = { title: "Matches" };

export default async function MatchesPage() {
  const user = await requireUser();
  const matches = await prisma.match.findMany({
    where: matchScope(user),
    orderBy: { createdAt: "desc" },
    include: {
      coach: { select: { firstName: true, lastName: true } },
      vacancy: { select: { title: true, club: { select: { name: true } } } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
    },
  });

  return (
    <div>
      <PageHeader title="Matches" description="Both sides said yes. Contact details are shared here." />
      {matches.length === 0 ? (
        <EmptyState title="No matches yet">
          {user.role === "COACH" ? "Express interest in vacancies you like." : "Express interest in coaches for your open vacancies."}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-white">
          {matches.map((m) => (
            <li key={m.id}>
              <Link href={`/matches/${m.id}`} className="flex flex-col gap-1 p-4 hover:bg-ink-50 sm:flex-row sm:justify-between">
                <div>
                  <p className="font-medium">{user.role === "COACH" ? m.vacancy.club.name : fullName(m.coach)}</p>
                  <p className="text-sm text-ink-600">{m.vacancy.title}</p>
                </div>
                <p className="text-sm text-ink-500">
                  {m.messages[0] ? `Last message ${formatDate(m.messages[0].createdAt)}` : `Matched ${formatDate(m.createdAt)}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

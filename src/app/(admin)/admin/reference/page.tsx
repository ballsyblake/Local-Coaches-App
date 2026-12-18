import { prisma } from "@/lib/db";
import { SubmitButton } from "@/components/submit-button";
import { PageHeader } from "@/components/ui";
import { addReference, renameReference } from "../actions";

export const metadata = { title: "Reference data" };

function RenameRow({ kind, id, name, suffix }: { kind: string; id: string; name: string; suffix?: string }) {
  return (
    <form action={renameReference} className="flex items-center gap-2">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input name="name" defaultValue={name} className="input" aria-label="Name" />
      {suffix && <span className="shrink-0 text-xs text-ink-500">{suffix}</span>}
      <SubmitButton className="btn-secondary" pendingText="…">Rename</SubmitButton>
    </form>
  );
}

function AddRow({ kind, parentId, rankLabel }: { kind: string; parentId: string; rankLabel: string }) {
  return (
    <form action={addReference} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="parentId" value={parentId} />
      <input name="name" placeholder="New name" className="input flex-1" aria-label="New name" required />
      <input name="rank" type="number" placeholder={rankLabel} className="input w-24" aria-label={rankLabel} required />
      <SubmitButton pendingText="…">Add</SubmitButton>
    </form>
  );
}

export default async function ReferencePage() {
  const sports = await prisma.sport.findMany({
    include: {
      accreditationTypes: { orderBy: { sortOrder: "asc" }, include: { levels: { orderBy: { rank: "asc" } } } },
      ageGroups: { orderBy: { sortOrder: "asc" } },
      competitionLevels: { orderBy: { rank: "asc" } },
    },
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Reference data"
        description="Add and rename only. Nothing is deleted, so no coach loses a qualification and no vacancy loses its requirement."
      />
      {sports.map((sport) => (
        <div key={sport.id} className="space-y-6">
          <h2 className="text-xl font-semibold">{sport.name}</h2>
          <section className="card space-y-4">
            <h3 className="font-semibold">Qualification ladders</h3>
            <p className="text-sm text-ink-600">
              A higher rank on the same ladder satisfies a lower requirement. Ranks aren&apos;t compared between ladders.
            </p>
            {sport.accreditationTypes.map((t) => (
              <div key={t.id} className="space-y-2 rounded-md border border-ink-200 p-3">
                <RenameRow kind="type" id={t.id} name={t.name} />
                <ul className="space-y-2 pl-4">
                  {t.levels.map((l) => (
                    <li key={l.id}><RenameRow kind="level" id={l.id} name={l.name} suffix={`rank ${l.rank}`} /></li>
                  ))}
                </ul>
                <div className="pl-4"><AddRow kind="level" parentId={t.id} rankLabel="Rank" /></div>
              </div>
            ))}
            <AddRow kind="type" parentId={sport.id} rankLabel="Order" />
          </section>
          <section className="card space-y-2">
            <h3 className="font-semibold">Age groups</h3>
            {sport.ageGroups.map((g) => <RenameRow key={g.id} kind="age" id={g.id} name={g.name} />)}
            <AddRow kind="age" parentId={sport.id} rankLabel="Order" />
          </section>
          <section className="card space-y-2">
            <h3 className="font-semibold">Competition levels</h3>
            {sport.competitionLevels.map((c) => <RenameRow key={c.id} kind="competition" id={c.id} name={c.name} suffix={`rank ${c.rank}`} />)}
            <AddRow kind="competition" parentId={sport.id} rankLabel="Rank" />
          </section>
        </div>
      ))}
    </div>
  );
}

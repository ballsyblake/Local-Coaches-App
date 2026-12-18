import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

/** Suburb lookup for the location picker. Signed-in users only. */
export async function GET(request: Request) {
  if (!(await getCurrentUser())) return new Response(null, { status: 401 });
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2) return Response.json([]);

  const byPostcode = /^\d{3,4}$/.test(q);
  const rows = await prisma.locality.findMany({
    where: byPostcode ? { postcode: { startsWith: q } } : { name: { startsWith: q } },
    orderBy: [{ name: "asc" }],
    take: 12,
    select: { id: true, name: true, state: true, postcode: true },
  });
  return Response.json(rows);
}

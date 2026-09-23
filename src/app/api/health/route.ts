import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Touches the database, so an unreachable or unmigrated one reports unhealthy. */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" });
  } catch (error) {
    console.error("[health] database unreachable:", error);
    return Response.json({ status: "error" }, { status: 503 });
  }
}

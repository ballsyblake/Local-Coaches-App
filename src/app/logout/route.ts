import { endSession } from "@/lib/auth";

// POST only, so a prefetched or embedded link can't sign somebody out.
export async function POST() {
  await endSession();
  return new Response(null, { status: 303, headers: { Location: "/" } });
}

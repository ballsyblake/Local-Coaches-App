import { consumeLoginToken, homePathFor, safeNext, startSession } from "@/lib/auth";

/**
 * Relative Location headers only: behind Render's proxy `request.url` carries
 * the internal host, and a redirect built from it sends people nowhere.
 */
function redirectTo(location: string) {
  return new Response(null, { status: 303, headers: { Location: location } });
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const token = params.get("token");
  if (!token) return redirectTo("/login?error=expired");

  const user = await consumeLoginToken(token);
  if (!user) return redirectTo("/login?error=expired");

  await startSession(user.id);
  return redirectTo(safeNext(params.get("next")) ?? homePathFor(user));
}

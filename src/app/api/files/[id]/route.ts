import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

/**
 * Evidence download: the owner and admins only. Anyone else gets a 404, the
 * same as a file that doesn't exist, so ids can't be probed.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 404 });

  const file = await prisma.upload.findUnique({ where: { id }, omit: { data: false } });
  if (!file || (file.ownerId !== user.id && user.role !== "ADMIN")) {
    return new Response(null, { status: 404 });
  }

  return new Response(file.data, {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(file.size),
      // Inline so an admin can view it; nosniff so it's never run as anything else.
      "Content-Disposition": `inline; filename="${file.filename.replace(/"/g, "")}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}

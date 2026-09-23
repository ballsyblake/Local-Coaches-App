import "server-only";

import { prisma } from "@/lib/db";

/**
 * Evidence files are stored as rows so the app needs no disk. Every row has to
 * cross the database connection when read, so keep the limit modest.
 */
export const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_MB || 8) * 1024 * 1024;

/** A certificate is a PDF or a photo of one. Nothing else is needed. */
const ALLOWED = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic"]);

export class UploadError extends Error {}

export function hasFile(value: FormDataEntryValue | null): value is File {
  return value instanceof File && value.size > 0;
}

export async function storeUpload(ownerId: string, file: File) {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new UploadError(`That file is over the ${MAX_UPLOAD_BYTES / 1024 / 1024} MB limit.`);
  }
  if (!ALLOWED.has(file.type)) {
    throw new UploadError("Upload a PDF or a photo (JPEG, PNG, WebP or HEIC).");
  }
  return prisma.upload.create({
    data: {
      ownerId,
      // Only the base name, and nothing that could break a header.
      filename: file.name.split(/[\\/]/).pop()!.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "evidence",
      mimeType: file.type,
      size: file.size,
      data: new Uint8Array(await file.arrayBuffer()),
    },
    select: { id: true },
  });
}

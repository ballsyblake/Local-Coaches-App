import { PrismaClient } from "@prisma-client";
import { createAdapter } from "@/lib/adapter";

function createClient() {
  return new PrismaClient({
    adapter: createAdapter(),
    // Evidence files live in the database. Nothing that lists accreditations
    // needs the bytes, and pulling them would cost a round trip per blob on
    // Turso. The download route asks for `data` explicitly.
    omit: { upload: { data: true } },
  });
}

// Hot reload would otherwise open a new connection on every edit.
const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createClient> };

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "better-sqlite3", "nodemailer"],
  experimental: {
    serverActions: {
      // Accreditation evidence is a scanned certificate or a PDF, not film.
      // Keep in step with MAX_UPLOAD_MB plus multipart overhead.
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;

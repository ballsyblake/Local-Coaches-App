/**
 * Loads suburb centroids from a CSV with the header
 *
 *   name,state,postcode,lat,lng
 *
 * Idempotent: rows are keyed on (name, state, postcode) and coordinates are
 * updated in place. The recommended source is the ABS Suburbs and Localities
 * (SAL) boundaries, CC BY 4.0, reduced to one centroid per suburb.
 *
 *   npm run localities:import -- path/to/localities.csv
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { PrismaClient } from "../generated/prisma/client.ts";
import { createAdapter } from "../src/lib/adapter.ts";

export function parseLocalities(csv: string) {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  if (header.replace(/\s/g, "").toLowerCase() !== "name,state,postcode,lat,lng") {
    throw new Error(`Expected header "name,state,postcode,lat,lng", got "${header}"`);
  }
  return lines.map((line, i) => {
    const [name, state, postcode, lat, lng] = line.split(",").map((v) => v.trim());
    const row = { name, state: state?.toUpperCase(), postcode, lat: Number(lat), lng: Number(lng) };
    if (!row.name || !row.state || !row.postcode || !Number.isFinite(row.lat) || !Number.isFinite(row.lng)) {
      throw new Error(`Line ${i + 2} is malformed: ${line}`);
    }
    return row;
  });
}

export async function importLocalities(db: PrismaClient, csv: string) {
  const rows = parseLocalities(csv);
  // Batched in transactions: one statement per round trip would take minutes
  // for ~15,000 suburbs against Turso.
  for (let i = 0; i < rows.length; i += 200) {
    await db.$transaction(
      rows.slice(i, i + 200).map((r) =>
        db.locality.upsert({
          where: { name_state_postcode: { name: r.name, state: r.state, postcode: r.postcode } },
          create: r,
          update: { lat: r.lat, lng: r.lng },
        }),
      ),
    );
  }
  return rows.length;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: npm run localities:import -- <file.csv>");
    process.exit(1);
  }
  const db = new PrismaClient({ adapter: createAdapter() });
  importLocalities(db, readFileSync(file, "utf8"))
    .then((n) => console.log(`[localities] ${n} rows imported`))
    .finally(() => db.$disconnect());
}

/**
 * Fast remap of BSEK schools → clean areas (batched SQL).
 * Run: npx tsx scripts/remap-school-areas.ts
 */
import { readFileSync } from "fs";
import path from "path";
import { Prisma, PrismaClient } from "@prisma/client";
import { config as loadEnv } from "dotenv";

loadEnv({ path: path.join(__dirname, "..", ".env") });

const prisma = new PrismaClient({
  datasources: process.env.DIRECT_URL
    ? { db: { url: process.env.DIRECT_URL } }
    : undefined,
});

type Row = {
  externalCode: string;
  name: string;
  address?: string;
  areaName: string;
  district: string;
  town: string;
  board?: string | null;
};

async function main() {
  const areasFile = path.join(__dirname, "..", "prisma", "data", "karachi-areas.json");
  const schoolsFile = path.join(__dirname, "..", "prisma", "data", "bsek-schools.json");
  const areaRows = JSON.parse(readFileSync(areasFile, "utf8")) as {
    name: string;
    district: string;
    town: string;
    type: string;
  }[];
  const schools = JSON.parse(readFileSync(schoolsFile, "utf8")) as Row[];

  console.log(`Ensuring ${areaRows.length} areas…`);
  for (let i = 0; i < areaRows.length; i += 80) {
    await prisma.area.createMany({
      data: areaRows.slice(i, i + 80).map((a) => ({
        name: a.name,
        district: a.district,
        town: a.town,
        type: a.type,
        isActive: true,
      })),
      skipDuplicates: true,
    });
  }
  await prisma.$executeRawUnsafe(`UPDATE "Area" SET "isActive" = true`);

  const dbAreas = await prisma.area.findMany({
    select: { id: true, name: true, district: true, town: true },
  });
  const byTriple = new Map(
    dbAreas.map((a) => [
      `${a.name}|${a.district}|${a.town}`.toLowerCase(),
      a.id,
    ]),
  );
  const byName = new Map<string, string>();
  for (const a of dbAreas) {
    if (!byName.has(a.name.toLowerCase())) byName.set(a.name.toLowerCase(), a.id);
  }

  const areaIdFor = (row: Row) =>
    byTriple.get(`${row.areaName}|${row.district}|${row.town}`.toLowerCase()) ||
    byName.get(row.areaName.toLowerCase());

  const unresolved = schools.filter((s) => !areaIdFor(s));
  if (unresolved.length) {
    throw new Error(
      `Unresolved ${unresolved.length} e.g. ${unresolved[0].areaName}`,
    );
  }

  console.log(`Remapping ${schools.length} schools (SQL batches)…`);
  const chunk = 40;
  for (let i = 0; i < schools.length; i += chunk) {
    const slice = schools.slice(i, i + chunk);
    const values = slice.map(
      (row) =>
        Prisma.sql`(${row.externalCode}, ${areaIdFor(row)!}, ${row.name}, ${row.address || ""}, ${row.board || "Sindh Board"})`,
    );
    await prisma.$executeRaw`
      UPDATE "School" AS s
      SET
        "areaId" = v.area_id,
        "name" = v.name,
        "address" = v.address,
        "board" = v.board,
        "status" = 'APPROVED'
      FROM (VALUES ${Prisma.join(values)}) AS v(code, area_id, name, address, board)
      WHERE s."externalCode" = v.code
    `;
    if ((i + chunk) % 400 === 0 || i + chunk >= schools.length) {
      console.log(`  ${Math.min(i + chunk, schools.length)}/${schools.length}`);
    }
  }

  const keep = new Set(schools.map((s) => s.areaName.toLowerCase()));
  const stale = dbAreas.filter((a) => !keep.has(a.name.toLowerCase()));
  if (stale.length) {
    // Only deactivate areas with zero coded schools after remap
    const stillUsed = await prisma.school.groupBy({
      by: ["areaId"],
      where: { externalCode: { not: null } },
      _count: true,
    });
    const usedIds = new Set(stillUsed.map((g) => g.areaId));
    const disableIds = stale.filter((a) => !usedIds.has(a.id)).map((a) => a.id);
    if (disableIds.length) {
      for (let i = 0; i < disableIds.length; i += 100) {
        await prisma.area.updateMany({
          where: { id: { in: disableIds.slice(i, i + 100) } },
          data: { isActive: false },
        });
      }
      console.log(`Deactivated ${disableIds.length} unused areas`);
    }
  }

  const sample = await prisma.area.findMany({
    where: {
      name: { in: ["Azeem Pura", "Landhi", "Korangi", "Azeem Pura 1443"] },
      isActive: true,
    },
    select: {
      name: true,
      _count: { select: { schools: { where: { status: "APPROVED" } } } },
    },
  });
  console.log("Sample areas:", sample);
  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

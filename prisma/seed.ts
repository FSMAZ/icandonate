/**
 * Seed Areas + Karachi institutions + BSEK school registry.
 * Run: npm run db:seed
 */
import { readFileSync } from "fs";
import path from "path";
import {
  InstitutionType,
  PrismaClient,
  SchoolStatus,
} from "@prisma/client";
import { config as loadEnv } from "dotenv";

loadEnv({ path: path.join(__dirname, "..", ".env") });

const prisma = new PrismaClient({
  datasources: process.env.DIRECT_URL
    ? { db: { url: process.env.DIRECT_URL } }
    : undefined,
});

async function withRetry<T>(
  label: string,
  fn: () => Promise<T>,
  attempts = 5,
): Promise<T> {
  let last: unknown;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      const msg = e instanceof Error ? e.message : String(e);
      console.warn(`  retry ${i}/${attempts} ${label}: ${msg.slice(0, 120)}`);
      await new Promise((r) => setTimeout(r, 1500 * i));
    }
  }
  throw last;
}

const MALIR_SCHOOLS = [
  "APSACS - South",
  "APSACS - North",
  "APSACS - Cambridge",
  "APSACS - West",
  "APSACS - Gul Mohar",
  "APSACS - Degree College",
  "Fazaia - School and College",
  "F.G Public School",
  "Foundation Public School - Malir",
  "Beaconhouse - Malir",
  "The Next School - Malir",
];

type AreaRow = {
  name: string;
  district: string;
  town: string;
  type: string;
};

type BranchRow = {
  areaName: string;
  district: string;
  town: string;
};

type InstitutionRow = {
  type: keyof typeof InstitutionType;
  name: string;
  branches: BranchRow[];
};

type BsekSchoolRow = {
  externalCode: string;
  name: string;
  type: keyof typeof InstitutionType;
  board: string | null;
  address?: string;
  areaName: string;
  district: string;
  town: string;
};

async function resolveArea(branch: BranchRow) {
  const existing = await prisma.area.findFirst({
    where: {
      name: { equals: branch.areaName, mode: "insensitive" },
      isActive: true,
    },
  });
  if (existing) {
    return existing;
  }

  return prisma.area.upsert({
    where: {
      name_district_town: {
        name: branch.areaName,
        district: branch.district,
        town: branch.town,
      },
    },
    create: {
      name: branch.areaName,
      district: branch.district,
      town: branch.town,
      type: "Locality",
      isActive: true,
    },
    update: { isActive: true },
  });
}

async function upsertInstitutionBranch(
  type: InstitutionType,
  name: string,
  areaId: string,
) {
  const existing = await prisma.school.findFirst({
    where: {
      areaId,
      name: { equals: name, mode: "insensitive" },
      type,
      externalCode: null,
    },
  });

  if (existing) {
    await prisma.school.update({
      where: { id: existing.id },
      data: { status: SchoolStatus.APPROVED, type },
    });
    return;
  }

  await prisma.school.create({
    data: {
      name,
      type,
      areaId,
      status: SchoolStatus.APPROVED,
      board: null,
    },
  });
}

async function loadAreaIdCache() {
  const all = await prisma.area.findMany({
    where: { isActive: true },
    select: { id: true, name: true, district: true, town: true },
  });
  const byTriple = new Map<string, string>();
  const byName = new Map<string, string>();
  for (const a of all) {
    byTriple.set(`${a.name}|${a.district}|${a.town}`.toLowerCase(), a.id);
    const nk = a.name.toLowerCase();
    if (!byName.has(nk)) byName.set(nk, a.id);
  }
  return { byTriple, byName };
}

async function seedBsekSchools(rows: BsekSchoolRow[]) {
  console.log(`Seeding ${rows.length} BSEK schools…`);

  // Ensure any area referenced by schools exists (bulk).
  let { byTriple, byName } = await withRetry("load areas", loadAreaIdCache);
  const missing: {
    name: string;
    district: string;
    town: string;
    type: string;
    isActive: boolean;
  }[] = [];
  const seenMissing = new Set<string>();
  for (const row of rows) {
    const triple = `${row.areaName}|${row.district}|${row.town}`.toLowerCase();
    if (byTriple.has(triple) || byName.has(row.areaName.toLowerCase())) continue;
    if (seenMissing.has(triple)) continue;
    seenMissing.add(triple);
    missing.push({
      name: row.areaName,
      district: row.district,
      town: row.town,
      type: "Locality",
      isActive: true,
    });
  }
  if (missing.length) {
    console.log(`  creating ${missing.length} missing areas…`);
    for (let i = 0; i < missing.length; i += 80) {
      const slice = missing.slice(i, i + 80);
      await withRetry(`create areas ${i}`, () =>
        prisma.area.createMany({ data: slice, skipDuplicates: true }),
      );
    }
    ({ byTriple, byName } = await withRetry("reload areas", loadAreaIdCache));
  }

  const areaIdFor = (row: BsekSchoolRow) => {
    const triple = `${row.areaName}|${row.district}|${row.town}`.toLowerCase();
    return byTriple.get(triple) || byName.get(row.areaName.toLowerCase());
  };

  const unresolved = rows.filter((r) => !areaIdFor(r));
  if (unresolved.length) {
    throw new Error(
      `Unresolved areas for ${unresolved.length} schools (e.g. ${unresolved[0].areaName})`,
    );
  }
  console.log(`  areas ready (${byName.size} names)`);

  // Bulk insert only (skipDuplicates). Avoids heavy findMany on pooler.
  const createChunk = 80;
  for (let i = 0; i < rows.length; i += createChunk) {
    const slice = rows.slice(i, i + createChunk).map((row) => ({
      name: row.name,
      type: InstitutionType[row.type] ?? InstitutionType.SCHOOL,
      board: row.board || "Sindh Board",
      externalCode: row.externalCode,
      address: row.address || "",
      areaId: areaIdFor(row)!,
      status: SchoolStatus.APPROVED,
    }));
    await withRetry(`create schools ${i}`, () =>
      prisma.school.createMany({ data: slice, skipDuplicates: true }),
    );
    console.log(`  inserted ${Math.min(i + createChunk, rows.length)}/${rows.length}`);
  }

  return rows.length;
}

async function main() {
  const bsekOnly = process.env.SEED_BSEK_ONLY === "1";
  const areasFile = path.join(__dirname, "data", "karachi-areas.json");
  const areas = JSON.parse(readFileSync(areasFile, "utf8")) as AreaRow[];

  console.log(`Seeding ${areas.length} areas (batched)…`);

  const chunk = 80;
  for (let i = 0; i < areas.length; i += chunk) {
    const slice = areas.slice(i, i + chunk).map((row) => ({
      name: row.name,
      district: row.district,
      town: row.town,
      type: row.type,
      isActive: true,
    }));
    await withRetry(`areas ${i}`, () =>
      prisma.area.createMany({
        data: slice,
        skipDuplicates: true,
      }),
    );
    console.log(`  areas ${Math.min(i + chunk, areas.length)}/${areas.length}`);
  }

  await withRetry("activate areas", () =>
    prisma.$executeRawUnsafe(`UPDATE "Area" SET "isActive" = true`),
  );

  // BSEK registry first (largest payload).
  const bsekFile = path.join(__dirname, "data", "bsek-schools.json");
  let bsekCount = 0;
  try {
    const bsek = JSON.parse(readFileSync(bsekFile, "utf8")) as BsekSchoolRow[];
    bsekCount = await seedBsekSchools(bsek);
  } catch (e) {
    console.warn("BSEK seed skipped:", e instanceof Error ? e.message : e);
  }

  let branchCount = 0;
  if (!bsekOnly) {
    const malirCantt = await withRetry("malir cantt area", () =>
      prisma.area.upsert({
        where: {
          name_district_town: {
            name: "Malir Cantt",
            district: "Malir",
            town: "Malir Cantt",
          },
        },
        create: {
          name: "Malir Cantt",
          district: "Malir",
          town: "Malir Cantt",
          type: "Cantonment",
          isActive: true,
        },
        update: {
          isActive: true,
          type: "Cantonment",
        },
      }),
    );

    console.log(
      `Seeding ${MALIR_SCHOOLS.length} Malir Cantt schools as APPROVED…`,
    );

    for (const name of MALIR_SCHOOLS) {
      await withRetry(`malir ${name}`, () =>
        upsertInstitutionBranch(
          InstitutionType.SCHOOL,
          name,
          malirCantt.id,
        ),
      );
    }

    const institutionsFile = path.join(
      __dirname,
      "data",
      "karachi-institutions.json",
    );
    const institutions = JSON.parse(
      readFileSync(institutionsFile, "utf8"),
    ) as InstitutionRow[];

    console.log(`Seeding ${institutions.length} institution brands…`);

    for (const inst of institutions) {
      const type = InstitutionType[inst.type];
      for (const branch of inst.branches) {
        try {
          const area = await withRetry(`area ${branch.areaName}`, () =>
            resolveArea(branch),
          );
          await withRetry(`brand ${inst.name}`, () =>
            upsertInstitutionBranch(type, inst.name, area.id),
          );
          branchCount += 1;
        } catch (e) {
          console.warn(
            `  brand skipped ${inst.name}/${branch.areaName}:`,
            e instanceof Error ? e.message.slice(0, 100) : e,
          );
        }
      }
    }
  } else {
    console.log("SEED_BSEK_ONLY=1 — skipped Malir/brand branches");
  }

  const activeCount = await prisma.area.count({ where: { isActive: true } });
  const schoolCount = await prisma.school.count();
  const codedCount = await prisma.school.count({
    where: { externalCode: { not: null } },
  });
  const byType = await prisma.school.groupBy({
    by: ["type"],
    _count: true,
  });
  console.log(
    `Done. Active areas: ${activeCount}, institutions: ${schoolCount} (coded: ${codedCount}, brands: ${branchCount}, bsek rows: ${bsekCount})`,
  );
  console.log(
    "By type:",
    byType.map((r) => `${r.type}=${r._count}`).join(", "),
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

/**
 * Seed Areas + Karachi institutions (schools/colleges/unis/institutes) with area branches.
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

const prisma = new PrismaClient();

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

async function main() {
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
    await prisma.area.createMany({
      data: slice,
      skipDuplicates: true,
    });
    console.log(`  areas ${Math.min(i + chunk, areas.length)}/${areas.length}`);
  }

  await prisma.$executeRawUnsafe(`UPDATE "Area" SET "isActive" = true`);

  const malirCantt = await prisma.area.upsert({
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
  });

  console.log(`Seeding ${MALIR_SCHOOLS.length} Malir Cantt schools as APPROVED…`);

  for (const name of MALIR_SCHOOLS) {
    await upsertInstitutionBranch(
      InstitutionType.SCHOOL,
      name,
      malirCantt.id,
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

  let branchCount = 0;
  console.log(`Seeding ${institutions.length} institution brands…`);

  for (const inst of institutions) {
    const type = InstitutionType[inst.type];
    for (const branch of inst.branches) {
      const area = await resolveArea(branch);
      await upsertInstitutionBranch(type, inst.name, area.id);
      branchCount += 1;
    }
  }

  const activeCount = await prisma.area.count({ where: { isActive: true } });
  const schoolCount = await prisma.school.count();
  const byType = await prisma.school.groupBy({
    by: ["type"],
    _count: true,
  });
  console.log(
    `Done. Active areas: ${activeCount}, institutions: ${schoolCount} (${branchCount} branches upserted)`,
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

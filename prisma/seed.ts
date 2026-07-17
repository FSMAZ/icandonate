/**
 * Seed Areas from prisma/data/karachi-areas.json and bootstrap Malir Cantt schools.
 * Run: npx tsx prisma/seed.ts   OR   npm run db:seed
 */
import { readFileSync } from "fs";
import path from "path";
import { PrismaClient, SchoolStatus } from "@prisma/client";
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

async function main() {
  const file = path.join(__dirname, "data", "karachi-areas.json");
  const areas = JSON.parse(readFileSync(file, "utf8")) as AreaRow[];

  console.log(`Seeding ${areas.length} areas…`);

  for (const row of areas) {
    await prisma.area.upsert({
      where: {
        name_district_town: {
          name: row.name,
          district: row.district,
          town: row.town,
        },
      },
      create: {
        name: row.name,
        district: row.district,
        town: row.town,
        type: row.type,
        // Active so users can pick the area and submit schools for review.
        isActive: true,
      },
      update: {
        type: row.type,
        isActive: true,
      },
    });
  }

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
    const existing = await prisma.school.findFirst({
      where: {
        areaId: malirCantt.id,
        name: { equals: name, mode: "insensitive" },
      },
    });
    if (existing) {
      await prisma.school.update({
        where: { id: existing.id },
        data: { status: SchoolStatus.APPROVED },
      });
    } else {
      await prisma.school.create({
        data: {
          name,
          areaId: malirCantt.id,
          status: SchoolStatus.APPROVED,
          board: null,
        },
      });
    }
  }

  // Activate any area that already has at least one approved school
  const withApproved = await prisma.school.findMany({
    where: { status: SchoolStatus.APPROVED },
    select: { areaId: true },
    distinct: ["areaId"],
  });
  if (withApproved.length) {
    await prisma.area.updateMany({
      where: { id: { in: withApproved.map((r) => r.areaId) } },
      data: { isActive: true },
    });
  }

  const activeCount = await prisma.area.count({ where: { isActive: true } });
  const schoolCount = await prisma.school.count();
  console.log(`Done. Active areas: ${activeCount}, schools: ${schoolCount}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

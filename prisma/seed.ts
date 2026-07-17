/**
 * Seed Areas from prisma/data/karachi-areas.json and bootstrap Malir Cantt schools.
 * Run: npm run db:seed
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

  console.log(`Seeding ${areas.length} areas (batched)…`);

  // Insert missing rows quickly; unique (name, district, town) skips duplicates.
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

  // Ensure types/active flag for already-existing rows
  await prisma.$executeRawUnsafe(`
    UPDATE "Area" SET "isActive" = true
  `);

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

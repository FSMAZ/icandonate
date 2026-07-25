/**
 * One school per area+name. Brand branches in different areas stay.
 * Same-area BSEK dual codes → keep one, reject rest.
 *
 * Run: npx tsx scripts/dedupe-campus-schools.ts
 */
import { PrismaClient, SchoolStatus } from "@prisma/client";
import { config as loadEnv } from "dotenv";
import path from "path";
import {
  campusDedupeKey,
  pickPrimaryCampus,
  stripGenderSuffix,
} from "../src/lib/school-dedupe";

loadEnv({ path: path.join(__dirname, "..", ".env") });

const prisma = new PrismaClient({
  datasources: process.env.DIRECT_URL
    ? { db: { url: process.env.DIRECT_URL } }
    : undefined,
});

async function sleep(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log("Loading approved coded schools…");
  const schools = await prisma.school.findMany({
    where: { status: SchoolStatus.APPROVED, externalCode: { not: null } },
    select: { id: true, name: true, areaId: true, externalCode: true },
  });
  console.log(`loaded ${schools.length}`);

  const groups = new Map<string, typeof schools>();
  for (const s of schools) {
    const key = campusDedupeKey(s.areaId, s.name);
    const list = groups.get(key);
    if (list) list.push(s);
    else groups.set(key, [s]);
  }

  const rejectIds: string[] = [];
  const primaryIds = new Set<string>();
  let mergedGroups = 0;

  for (const list of groups.values()) {
    if (list.length < 2) continue;
    mergedGroups += 1;
    const primary = pickPrimaryCampus(list);
    primaryIds.add(primary.id);
    const clean = stripGenderSuffix(primary.name);
    if (clean !== primary.name) {
      await prisma.school.update({
        where: { id: primary.id },
        data: { name: clean },
      });
    }
    for (const dup of list) {
      if (dup.id === primary.id) continue;
      rejectIds.push(dup.id);
    }
  }

  console.log(`merge groups ${mergedGroups}, will reject ${rejectIds.length}`);

  // Only move listings that actually use duplicate school ids (usually few/none)
  const listed = await prisma.listing.findMany({
    where: { schoolId: { in: rejectIds } },
    select: { id: true, schoolId: true },
  });
  if (listed.length) {
    console.log(`reassigning ${listed.length} listings…`);
    // Build dup → primary map
    const primaryByDup = new Map<string, string>();
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const primary = pickPrimaryCampus(list);
      for (const dup of list) {
        if (dup.id !== primary.id) primaryByDup.set(dup.id, primary.id);
      }
    }
    for (const row of listed) {
      const to = row.schoolId ? primaryByDup.get(row.schoolId) : undefined;
      if (!to) continue;
      await prisma.listing.update({
        where: { id: row.id },
        data: { schoolId: to },
      });
    }
  } else {
    console.log("no listings on duplicate schools");
  }

  // Reject in sequential chunks (avoid pooler max clients)
  for (let i = 0; i < rejectIds.length; i += 50) {
    const ids = rejectIds.slice(i, i + 50);
    await prisma.school.updateMany({
      where: { id: { in: ids } },
      data: {
        status: SchoolStatus.REJECTED,
        reviewNote: "Duplicate same-area name; keep primary only",
      },
    });
    if ((i + 50) % 500 === 0 || i + 50 >= rejectIds.length) {
      console.log(`  rejected ${Math.min(i + 50, rejectIds.length)}/${rejectIds.length}`);
    }
    await sleep(50);
  }

  const approved = await prisma.school.count({
    where: { status: SchoolStatus.APPROVED, externalCode: { not: null } },
  });
  console.log(JSON.stringify({ mergedGroups, rejected: rejectIds.length, approvedCoded: approved }));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

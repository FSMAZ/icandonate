/**
 * One school per area (exact + fuzzy near-duplicates).
 * Brand branches in different areas stay.
 *
 * Run: npx tsx scripts/dedupe-campus-schools.ts
 */
import { PrismaClient, SchoolStatus } from "@prisma/client";
import { config as loadEnv } from "dotenv";
import path from "path";
import {
  dedupeCampusSchools,
  isSameCampusName,
  pickPrimaryCampus,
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

  // Smoke-check fuzzy rules
  const samples: [string, string, boolean][] = [
    ["NEW DAWN ENGLISH GRAMMAR SECONDARY SCHOOL", "NEW DAWN GRAMMAR ENGLISH SECONDARY SCHOOL", true],
    ["DMC MUHAMMAD ALI JINNAH MODEL SECONDARY", "DMC MUHAMMAD ALI JUNNAH MODEL SECONDARY", true],
    ["THE NEXT SCHOOL", "THE NEXT SCHOOL MALIR", true],
    ["IQRA PUBLIC SCHOOL", "IQRA HADIQAT UL ATFAL SECONDARY SCHOOL", false],
  ];
  for (const [a, b, expect] of samples) {
    const got = isSameCampusName(a, b);
    console.log(`  ${got === expect ? "ok" : "FAIL"} ${a.slice(0, 28)}… ~ ${b.slice(0, 28)}… => ${got}`);
  }

  const byArea = new Map<string, typeof schools>();
  for (const s of schools) {
    const list = byArea.get(s.areaId);
    if (list) list.push(s);
    else byArea.set(s.areaId, [s]);
  }

  const rejectIds: string[] = [];
  let mergedGroups = 0;

  for (const areaSchools of Array.from(byArea.values())) {
    const kept = dedupeCampusSchools(areaSchools);
    const keepIds = new Set(kept.map((k) => k.id));
    if (kept.length < areaSchools.length) {
      mergedGroups += areaSchools.length - kept.length;
    }
    for (const s of areaSchools) {
      if (!keepIds.has(s.id)) rejectIds.push(s.id);
    }
  }

  // Also reject any leftover that fuzzy-match a kept primary in same area
  // (already covered by dedupeCampusSchools)

  console.log(`will reject ${rejectIds.length} (collapsed ~${mergedGroups})`);

  const listed = await prisma.listing.findMany({
    where: { schoolId: { in: rejectIds } },
    select: { id: true, schoolId: true },
  });
  if (listed.length) {
    console.log(`reassigning ${listed.length} listings…`);
    // Map each reject id → primary in its area via fuzzy pick
    const primaryByReject = new Map<string, string>();
    for (const areaSchools of Array.from(byArea.values())) {
      const kept = dedupeCampusSchools(areaSchools);
      for (const s of areaSchools) {
        if (kept.some((k) => k.id === s.id)) continue;
        const primary =
          kept.find((k) => isSameCampusName(k.name, s.name)) ||
          pickPrimaryCampus(kept);
        if (primary) primaryByReject.set(s.id, primary.id);
      }
    }
    for (const row of listed) {
      const to = row.schoolId ? primaryByReject.get(row.schoolId) : undefined;
      if (!to) continue;
      await prisma.listing.update({
        where: { id: row.id },
        data: { schoolId: to },
      });
    }
  } else {
    console.log("no listings on duplicate schools");
  }

  for (let i = 0; i < rejectIds.length; i += 50) {
    const ids = rejectIds.slice(i, i + 50);
    await prisma.school.updateMany({
      where: { id: { in: ids } },
      data: {
        status: SchoolStatus.REJECTED,
        reviewNote: "Near-duplicate same-area name; keep primary only",
      },
    });
    if ((i + 50) % 500 === 0 || i + 50 >= rejectIds.length) {
      console.log(`  rejected ${Math.min(i + 50, rejectIds.length)}/${rejectIds.length}`);
    }
    await sleep(40);
  }

  const approved = await prisma.school.count({
    where: { status: SchoolStatus.APPROVED, externalCode: { not: null } },
  });
  console.log(JSON.stringify({ rejected: rejectIds.length, approvedCoded: approved }));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

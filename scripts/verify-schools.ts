import { PrismaClient } from "@prisma/client";
import { config as loadEnv } from "dotenv";
import path from "path";

loadEnv({ path: path.join(__dirname, "..", ".env") });

const prisma = new PrismaClient({
  datasources: process.env.DIRECT_URL
    ? { db: { url: process.env.DIRECT_URL } }
    : undefined,
});

async function main() {
  const byDist = await prisma.school.groupBy({
    by: ["areaId"],
    where: { externalCode: { not: null } },
    _count: true,
  });
  const areas = await prisma.area.findMany({
    where: { id: { in: byDist.map((d) => d.areaId) } },
    select: { id: true, name: true, district: true },
  });
  const amap = new Map(areas.map((a) => [a.id, a]));
  const dist: Record<string, number> = {};
  const top: { n: number; name: string; d: string }[] = [];
  for (const g of byDist) {
    const a = amap.get(g.areaId);
    if (!a) continue;
    dist[a.district] = (dist[a.district] || 0) + g._count;
    top.push({ n: g._count, name: a.name, d: a.district });
  }
  top.sort((a, b) => b.n - a.n);
  console.log("by district", dist);
  console.log("top 20 areas");
  for (const t of top.slice(0, 20)) {
    console.log(String(t.n).padStart(5), t.name, `(${t.d})`);
  }
  console.log("areas with schools", top.length);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

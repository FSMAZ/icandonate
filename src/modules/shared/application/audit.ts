import type { AuditEntityType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function writeAuditLog(input: {
  entityType: AuditEntityType;
  entityId: string;
  action: string;
  actorId?: string | null;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  ip?: string;
}) {
  return prisma.auditLog.create({
    data: {
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      actorId: input.actorId || null,
      before: input.before ?? undefined,
      after: input.after ?? undefined,
      ip: input.ip || "",
    },
  });
}

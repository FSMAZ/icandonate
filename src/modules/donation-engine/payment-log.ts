import {
  PaymentGateway,
  PaymentLogLevel,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function logPaymentEvent(input: {
  paymentId?: string | null;
  donationId?: string | null;
  gateway?: PaymentGateway | null;
  event: string;
  level?: PaymentLogLevel;
  message?: string;
  payload?: Prisma.InputJsonValue;
}) {
  return prisma.paymentLog.create({
    data: {
      paymentId: input.paymentId || null,
      donationId: input.donationId || null,
      gateway: input.gateway || null,
      event: input.event,
      level: input.level || PaymentLogLevel.INFO,
      message: input.message || "",
      payload: input.payload,
    },
  });
}

export async function listPaymentLogs(input?: {
  paymentId?: string;
  donationId?: string;
  gateway?: PaymentGateway;
  take?: number;
}) {
  return prisma.paymentLog.findMany({
    where: {
      ...(input?.paymentId ? { paymentId: input.paymentId } : {}),
      ...(input?.donationId ? { donationId: input.donationId } : {}),
      ...(input?.gateway ? { gateway: input.gateway } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: input?.take ?? 100,
  });
}

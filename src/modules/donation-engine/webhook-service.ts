import {
  PaymentGateway,
  PaymentLogLevel,
  PaymentStatus,
  WebhookEventStatus,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPaymentProvider, resolveGateway } from "@/modules/payment/registry";
import { applyPaymentSucceeded, markPaymentFailed } from "@/modules/payment/payment-service";
import { logPaymentEvent } from "./payment-log";

/** Provider-independent webhook ingress. */
export async function processProviderWebhook(input: {
  gateway: PaymentGateway | string;
  headers: Headers;
  rawBody: string;
}) {
  const gateway = resolveGateway(input.gateway);
  const provider = getPaymentProvider(gateway);
  if (!provider.capabilities.supportsWebhook || !provider.parseWebhook) {
    throw new Error(`${gateway} does not support webhooks`);
  }

  const normalized = await provider.parseWebhook({
    headers: input.headers,
    rawBody: input.rawBody,
  });

  const externalEventId =
    normalized.externalEventId || `${gateway}-${Date.now()}`;

  const existing = await prisma.paymentWebhookEvent.findUnique({
    where: {
      gateway_externalEventId: { gateway, externalEventId },
    },
  });
  if (existing?.status === WebhookEventStatus.PROCESSED) {
    return { duplicate: true, event: existing };
  }

  const event = await prisma.paymentWebhookEvent.upsert({
    where: {
      gateway_externalEventId: { gateway, externalEventId },
    },
    create: {
      gateway,
      externalEventId,
      eventType: normalized.eventType,
      payload: normalized.raw as Prisma.InputJsonValue,
      status: WebhookEventStatus.PENDING,
      paymentId: normalized.paymentId || null,
    },
    update: {
      eventType: normalized.eventType,
      payload: normalized.raw as Prisma.InputJsonValue,
      status: WebhookEventStatus.PENDING,
      error: "",
    },
  });

  try {
    const payment =
      (normalized.paymentId
        ? await prisma.payment.findUnique({ where: { id: normalized.paymentId } })
        : null) ||
      (normalized.paymentExternalId
        ? await prisma.payment.findFirst({
            where: { externalId: normalized.paymentExternalId, gateway },
          })
        : null);

    if (!payment && normalized.outcome === "ignored") {
      await prisma.paymentWebhookEvent.update({
        where: { id: event.id },
        data: {
          status: WebhookEventStatus.IGNORED,
          processedAt: new Date(),
        },
      });
      return { duplicate: false, event, ignored: true };
    }

    if (!payment) {
      throw new Error("Payment not found for webhook event");
    }

    await prisma.paymentWebhookEvent.update({
      where: { id: event.id },
      data: { paymentId: payment.id },
    });

    await logPaymentEvent({
      paymentId: payment.id,
      donationId: payment.donationId,
      gateway,
      event: `webhook.${normalized.eventType}`,
      message: `Webhook outcome: ${normalized.outcome}`,
      payload: normalized.raw as Prisma.InputJsonValue,
    });

    if (normalized.outcome === "succeeded") {
      await applyPaymentSucceeded({
        paymentId: payment.id,
        externalId: normalized.paymentExternalId,
        source: "webhook",
      });
    } else if (normalized.outcome === "failed") {
      await markPaymentFailed({
        paymentId: payment.id,
        failureCode: normalized.failureCode,
        failureMessage: normalized.failureMessage || "Payment failed",
      });
    } else if (normalized.outcome === "refunded") {
      const open = await prisma.refund.findFirst({
        where: {
          paymentId: payment.id,
          status: { in: ["REQUESTED", "PROCESSING", "APPROVED"] },
        },
      });
      if (open) {
        await prisma.refund.update({
          where: { id: open.id },
          data: { status: "COMPLETED", completedAt: new Date() },
        });
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.REFUNDED },
        });
      } else {
        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.REFUNDED },
        });
      }
    }

    const processed = await prisma.paymentWebhookEvent.update({
      where: { id: event.id },
      data: {
        status: WebhookEventStatus.PROCESSED,
        processedAt: new Date(),
      },
    });

    return { duplicate: false, event: processed };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Webhook processing failed";
    await prisma.paymentWebhookEvent.update({
      where: { id: event.id },
      data: {
        status: WebhookEventStatus.FAILED,
        error: message,
        processedAt: new Date(),
      },
    });
    await logPaymentEvent({
      gateway,
      event: "webhook.failed",
      level: PaymentLogLevel.ERROR,
      message,
    });
    throw e;
  }
}

import {
  CampaignStatus,
  CampaignType,
  DonationFrequency,
  DonationStatus,
  PaymentGateway,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertDonatable } from "@/modules/campaign/campaign-service";
import { createPaymentForDonation } from "@/modules/payment/payment-service";
import { resolveGateway } from "@/modules/payment/registry";
import { logPaymentEvent } from "./payment-log";

export type StartDonationInput = {
  campaignId: string;
  amount: number;
  donorId?: string | null;
  donorName?: string;
  donorEmail?: string;
  donorPhone?: string;
  message?: string;
  gateway?: PaymentGateway | string;
  isAnonymous?: boolean;
  isCorporate?: boolean;
  organizationName?: string;
  taxId?: string;
  isZakat?: boolean;
  isSadaqah?: boolean;
  frequency?: DonationFrequency | string;
};

/**
 * Shared Donation Engine entrypoint - works for every CampaignType.
 * Provider-independent: gateway resolved via payment registry.
 */
export async function startDonation(input: StartDonationInput) {
  if (!Number.isInteger(input.amount) || input.amount < 100) {
    throw new Error("Minimum donation is Rs 100");
  }

  const campaign = await prisma.campaign.findUnique({
    where: { id: input.campaignId },
  });
  if (!campaign) throw new Error("Campaign not found");
  assertDonatable(campaign);

  const remaining = Math.max(0, campaign.goalAmount - campaign.raisedAmount);
  if (remaining <= 0 && campaign.status === CampaignStatus.FUNDED) {
    throw new Error("Campaign goal already reached");
  }
  const oneShot =
    !campaign.allowPartialDonations ||
    campaign.type === CampaignType.EDUCATION_FEES;
  if (oneShot && input.amount < remaining && remaining > 0) {
    throw new Error(
      `This request requires the full remaining amount (Rs ${remaining})`,
    );
  }
  if (
    !oneShot &&
    campaign.allowPartialDonations &&
    remaining > 0 &&
    input.amount > remaining
  ) {
    throw new Error(`Maximum donation for this campaign is Rs ${remaining}`);
  }

  if (input.isZakat && !campaign.zakatEligible) {
    throw new Error("This campaign is not marked zakat-eligible");
  }
  if (input.isSadaqah && !campaign.sadaqahEligible) {
    throw new Error("This campaign is not marked sadaqah-eligible");
  }

  const frequency =
    (input.frequency as DonationFrequency) || DonationFrequency.ONE_TIME;
  if (
    frequency !== DonationFrequency.ONE_TIME &&
    !campaign.allowRecurringDonations
  ) {
    throw new Error("This campaign does not accept recurring donations");
  }

  const isAnonymous = Boolean(input.isAnonymous);
  if (isAnonymous && !campaign.allowAnonymousDonations) {
    throw new Error("Anonymous donations are not allowed for this campaign");
  }

  const isCorporate = Boolean(input.isCorporate) && !isAnonymous;
  if (isCorporate && !input.organizationName?.trim()) {
    throw new Error("Organization name is required for corporate donations");
  }

  const gateway = resolveGateway(input.gateway);

  const donation = await prisma.donation.create({
    data: {
      campaignId: input.campaignId,
      donorId: input.donorId || null,
      donorName: isAnonymous
        ? "Anonymous"
        : isCorporate
          ? input.organizationName!.trim()
          : input.donorName?.trim() || "Anonymous",
      donorEmail: input.donorEmail?.trim() || "",
      donorPhone: input.donorPhone?.trim() || "",
      amount: input.amount,
      amountPaid: 0,
      message: input.message?.trim() || "",
      status: DonationStatus.PENDING,
      isAnonymous,
      isCorporate,
      organizationName: isCorporate ? input.organizationName!.trim() : "",
      taxId: input.taxId?.trim() || "",
      isZakat: Boolean(input.isZakat),
      isSadaqah:
        Boolean(input.isSadaqah) ||
        (!input.isZakat && campaign.sadaqahEligible),
      frequency,
      recurringActive: frequency !== DonationFrequency.ONE_TIME,
      nextChargeAt:
        frequency !== DonationFrequency.ONE_TIME
          ? nextChargeDate(frequency)
          : null,
    },
  });

  await logPaymentEvent({
    donationId: donation.id,
    gateway,
    event: "donation.started",
    message: `Donation started (${frequency}${isCorporate ? ", corporate" : ""}${isAnonymous ? ", anonymous" : ""})`,
  });

  const { payment, intent } = await createPaymentForDonation({
    donationId: donation.id,
    amount: input.amount,
    gateway,
    metadata: {
      campaignId: campaign.id,
      campaignType: campaign.type,
      frequency,
    },
  });

  return {
    donation,
    payment,
    intent,
    slug: campaign.slug,
    shareUrl: `/assist/c/${campaign.slug}`,
  };
}

function nextChargeDate(frequency: DonationFrequency): Date {
  const d = new Date();
  switch (frequency) {
    case DonationFrequency.WEEKLY:
      d.setDate(d.getDate() + 7);
      break;
    case DonationFrequency.MONTHLY:
      d.setMonth(d.getMonth() + 1);
      break;
    case DonationFrequency.QUARTERLY:
      d.setMonth(d.getMonth() + 3);
      break;
    case DonationFrequency.YEARLY:
      d.setFullYear(d.getFullYear() + 1);
      break;
    default:
      break;
  }
  return d;
}

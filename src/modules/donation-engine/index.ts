/**
 * Shared Donation Engine — provider-independent, campaign-type agnostic.
 *
 * Features: one-time / recurring / anonymous / corporate donations,
 * campaign sharing, receipts + tax receipts, transaction history,
 * refunds, pending/failed payments, payment logs, webhook processing.
 * Gateways: Bank Transfer, JazzCash, EasyPaisa, Stripe, PayFast (+ register more).
 */

export { startDonation } from "./donation-service";
export type { StartDonationInput } from "./donation-service";
export {
  issueDonationReceipt,
  issueTaxReceipt,
  getReceiptById,
  listReceiptsForDonor,
} from "./receipt-service";
export { requestRefund, processRefund } from "./refund-service";
export {
  getDonorTransactionHistory,
  listPendingPayments,
  listFailedPayments,
} from "./history-service";
export {
  buildCampaignShareUrl,
  buildShareLinks,
  recordCampaignShare,
  getShareStats,
} from "./share-service";
export { processProviderWebhook } from "./webhook-service";
export { logPaymentEvent, listPaymentLogs } from "./payment-log";

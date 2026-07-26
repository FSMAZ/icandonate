import type { CampaignType } from "@prisma/client";
import { getPlugin } from "@/modules/shared/registry";
import {
  sharedCampaignFaq,
  type CampaignFaqItem,
} from "@/modules/shared/domain/plugin";

export type { CampaignFaqItem };

/** Public FAQ - delegated to the assistance type plugin (no type switches). */
export function getCampaignFaq(
  type: CampaignType,
  ctx: {
    institutionName?: string;
    payeeLabel?: string;
  } = {},
): CampaignFaqItem[] {
  const plugin = getPlugin(type);
  if (plugin?.buildFaq) {
    return plugin.buildFaq(ctx);
  }
  const payee =
    ctx.payeeLabel || ctx.institutionName || "the verified institution";
  return sharedCampaignFaq(payee);
}

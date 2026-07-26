import type { CampaignType } from "./domain/campaign-type";
import type { AssistanceTypeDefinition } from "./domain/plugin";
import { booksCampaignPlugin } from "@/modules/books/adapter";
import { educationFeesPlugin } from "@/modules/fee-assistance/plugin";
import { medicalCampaignPlugin } from "@/modules/medical-assistance/plugin";

/**
 * Single registry of assistance modules.
 * Adding a future type = Prisma enum + plugin file + one line here.
 * Engines must never branch on CampaignType - always call getPlugin(type).
 */
const plugins: AssistanceTypeDefinition[] = [
  booksCampaignPlugin,
  educationFeesPlugin,
  medicalCampaignPlugin,
];

const byType = new Map(plugins.map((p) => [p.type, p]));

/** Register a future CampaignType plugin without editing engines. */
export function registerCampaignType(plugin: AssistanceTypeDefinition) {
  plugins.push(plugin);
  byType.set(plugin.type, plugin);
}

export function getPlugin(type: string): AssistanceTypeDefinition | undefined {
  return byType.get(type as CampaignType);
}

export function requirePlugin(type: string): AssistanceTypeDefinition {
  const plugin = getPlugin(type);
  if (!plugin) {
    throw new Error(`No assistance module registered for type: ${type}`);
  }
  return plugin;
}

export function listEnabledPlugins() {
  return plugins.filter((p) => p.enabled);
}

export function listCampaignEnginePlugins() {
  return plugins.filter((p) => p.enabled && p.usesCampaignEngine);
}

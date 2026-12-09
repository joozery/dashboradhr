import "server-only";
import { collections } from "./db";
import { documentSettingsId, mergeDocSettings, type DocSettings } from "./doc-settings";

export async function getDocSettings(branchId?: string): Promise<DocSettings> {
  const { settings } = await collections();
  const defaultDocs = mergeDocSettings(await settings.findOne({ _id: documentSettingsId() }));
  if (!branchId) return defaultDocs;
  const branchDocs = await settings.findOne({ _id: documentSettingsId(branchId) });
  return branchDocs ? mergeDocSettings(branchDocs, defaultDocs) : defaultDocs;
}

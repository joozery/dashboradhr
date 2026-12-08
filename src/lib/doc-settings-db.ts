import "server-only";
import { collections } from "./db";
import { mergeDocSettings, type DocSettings } from "./doc-settings";

export async function getDocSettings(): Promise<DocSettings> {
  const { settings } = await collections();
  return mergeDocSettings(await settings.findOne({ _id: "documents" }));
}

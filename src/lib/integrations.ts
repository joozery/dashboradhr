import "server-only";
import { collections } from "./db";
import { decryptSecret } from "./secrets";

export const AI_PROVIDERS = {
  anthropic: { label: "Anthropic (Claude)", defaultModel: "claude-sonnet-5-5", keyHint: "sk-ant-…" },
  openai: { label: "OpenAI", defaultModel: "gpt-4o-mini", keyHint: "sk-…" },
  gemini: { label: "Google Gemini", defaultModel: "gemini-2.0-flash", keyHint: "AIza…" },
} as const;
export type AiProvider = keyof typeof AI_PROVIDERS;
export const isAiProvider = (v: unknown): v is AiProvider => typeof v === "string" && v in AI_PROVIDERS;

export type ScannerDevice = { id: string; name: string; secretHash: string; createdAt: string; lastSeen?: string; sn?: string; branchId?: string };
/** Stored in settings as _id "integrations". Keys are always encrypted (see secrets.ts); the UI only ever gets masks. */
export type IntegrationsDoc = {
  _id: "integrations";
  ai?: Partial<Record<AiProvider, { keyEnc: string; mask: string; model: string; updatedAt: string }>>;
  activeAi?: AiProvider;
  aiMonthlyLimit?: number; // max AI calls per month (budget guard); 0 = unlimited
  fcm?: { projectId: string; credEnc: string; clientEmail: string; updatedAt: string };
  apns?: { keyId: string; teamId: string; bundleId: string; sandbox: boolean; keyEnc: string; updatedAt: string };
  scanners?: ScannerDevice[];
};

export async function getIntegrations(): Promise<IntegrationsDoc> {
  const { settings } = await collections();
  return ((await settings.findOne({ _id: "integrations" })) as IntegrationsDoc | null) ?? { _id: "integrations" };
}

/** Decrypted key + model of the active AI provider, or undefined when none is configured. */
export async function getActiveAi() {
  const doc = await getIntegrations();
  const provider = doc.activeAi && doc.ai?.[doc.activeAi] ? doc.activeAi : (Object.keys(doc.ai ?? {})[0] as AiProvider | undefined);
  const entry = provider && doc.ai?.[provider];
  const apiKey = entry ? decryptSecret(entry.keyEnc) : undefined;
  if (!provider || !entry || !apiKey) return undefined;
  return { provider, apiKey, model: entry.model, limit: doc.aiMonthlyLimit ?? 100 };
}

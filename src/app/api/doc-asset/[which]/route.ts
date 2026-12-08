import { requireUser } from "@/lib/auth";
import { MANAGERS } from "@/lib/config";
import { getDocSettings } from "@/lib/doc-settings-db";
import { readFile, storageConfigured } from "@/lib/storage";

/** Preview of the saved letterhead logo / signature image for the settings page (HR and executives only). */
export async function GET(_req: Request, { params }: { params: Promise<{ which: string }> }) {
  const { which } = await params;
  await requireUser(MANAGERS);
  if (!storageConfigured()) return new Response("storage not configured", { status: 503 });
  const docs = await getDocSettings();
  const file = which === "logo" ? docs.logo : which === "signature" ? docs.signer.image : undefined;
  if (!file) return new Response("not found", { status: 404 });
  const { body, type } = await readFile(file.key);
  return new Response(body as BodyInit, { headers: { "Content-Type": type, "Cache-Control": "private, no-store" } });
}

import { admsDevice, text } from "@/lib/adms";

/** The device polls for commands; we never send any. */
export async function GET(request: Request) {
  return (await admsDevice(request)) ? text("OK") : text("UNKNOWN DEVICE", 403);
}

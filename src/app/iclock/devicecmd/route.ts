import { admsDevice, text } from "@/lib/adms";

export async function POST(request: Request) {
  return (await admsDevice(request)) ? text("OK") : text("UNKNOWN DEVICE", 403);
}

import { recordScan } from "@/lib/scan";
import { admsDevice, admsTime, text } from "@/lib/adms";

/**
 * ZKTeco "ADMS" push protocol (Cloud Server setting on the device). The device first GETs its options, then POSTs
 * ATTLOG records as tab-separated lines: PIN \t YYYY-MM-DD HH:MM:SS \t status \t verify \t ...  PIN = employee code.
 */
export async function GET(request: Request) {
  const device = await admsDevice(request);
  if (!device) return text("UNKNOWN DEVICE", 403);
  const sn = new URL(request.url).searchParams.get("SN");
  return text([`GET OPTION FROM: ${sn}`, "ATTLOGStamp=None", "OPERLOGStamp=9999", "ATTPHOTOStamp=None", "ErrorDelay=30", "Delay=10", "TransTimes=00:00;12:00", "TransInterval=1", "TransFlag=TransData AttLog", "TimeZone=7", "Realtime=1", "Encrypt=None", ""].join("\n"));
}

export async function POST(request: Request) {
  const device = await admsDevice(request);
  if (!device) return text("UNKNOWN DEVICE", 403);
  if ((new URL(request.url).searchParams.get("table") ?? "").toUpperCase() !== "ATTLOG") return text("OK");
  const raw = await request.text();
  console.log(`[adms] ${device.name} ATTLOG body: ${JSON.stringify(raw.slice(0, 600))}`);
  const lines = raw.split(/\r?\n/).map((l) => l.split("\t")).filter((c) => c.length >= 2 && c[0].trim());
  const scans = lines.map((c) => ({ pin: c[0].trim(), at: admsTime(c[1]) })).filter((s) => !Number.isNaN(s.at.getTime())).sort((a, b) => a.at.getTime() - b.at.getTime());
  let n = 0;
  for (const s of scans) {
    const r = await recordScan(s.pin, s.at, device, 60 * 86400_000);
    console.log(`[adms] pin=${s.pin} at=${s.at.toISOString()} → ${r.ok ? r.kind : `${r.status} ${r.error}`}`);
    // Unknown PINs or very old records are skipped but still acknowledged, otherwise the device would resend them forever.
    if (r.ok || r.status === 404 || r.status === 400) n++;
  }
  return text(`OK:${n}`);
}

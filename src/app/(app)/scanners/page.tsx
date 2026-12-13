import { Activity, Fingerprint, Wifi } from "lucide-react";
import { ScannersManager, type ScannerRow } from "@/components/scanners/ScannersManager";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatGrid } from "@/components/ui/StatGrid";
import { headers } from "next/headers";
import { requireUser } from "@/lib/auth";
import { collections } from "@/lib/db";
import { bangkokDate } from "@/lib/format";
import { getIntegrations } from "@/lib/integrations";

export const metadata = { title: "เครื่องสแกน | HR Dashboard" };

export default async function ScannersPage() {
  const me = await requireUser();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost";
  const origin = `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
  const [doc, { branches, punches }] = await Promise.all([getIntegrations(), collections()]);
  const branchList = await branches.find().sort({ _id: 1 }).toArray();
  const today = bangkokDate();
  const todays = await punches.find({ date: today }).toArray();
  const now = Date.now();
  const rows: ScannerRow[] = (doc.scanners ?? []).map((d) => {
    const branch = branchList.find((b) => b._id === d.branchId)?.name ?? "";
    const label = branch ? `${branch} · ${d.name}` : d.name;
    return {
      id: d.id, name: d.name, sn: d.sn, branchId: d.branchId, kind: d.sn ? "zkteco" : "api", branch, lastSeen: d.lastSeen,
      todayScans: todays.reduce((n, p) => n + (p.inVia === label ? 1 : 0) + (p.outVia === label && p.checkOut !== p.checkIn ? 1 : 0), 0),
      online: d.lastSeen ? now - new Date(d.lastSeen).getTime() < 15 * 60_000 : false,
    };
  });
  return (
    <>
      <PageHeader title="เครื่องสแกนลายนิ้วมือ / ใบหน้า" description="เครื่อง ZKTeco ที่ส่งเวลาสแกนเข้าระบบอัตโนมัติ ตั้งค่าที่เครื่อง: Cloud Server = 187.77.129.183 พอร์ต 8099 (HTTP) และตั้ง User ID เป็นตัวเลข แล้วใส่เลขเดียวกันที่ช่อง “รหัสในเครื่องสแกน” ในหน้าแก้ไขพนักงาน" />
      <StatGrid>
        <StatCard icon={Fingerprint} tone="brand" label="เครื่องทั้งหมด" value={`${rows.length} เครื่อง`} />
        <StatCard icon={Wifi} tone="success" label="ออนไลน์ (15 นาทีล่าสุด)" value={`${rows.filter((r) => r.online).length} เครื่อง`} />
        <StatCard icon={Activity} label="สแกนวันนี้" value={`${rows.reduce((n, r) => n + r.todayScans, 0)} ครั้ง`} />
      </StatGrid>
      <div style={{ height: 20 }} />
      <ScannersManager rows={rows} branches={branchList.map((b) => ({ id: b._id, name: b.name }))} canEdit={me.role === "executive"} origin={origin} />
    </>
  );
}

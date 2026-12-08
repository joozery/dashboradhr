import { CalendarCheck, CalendarClock, CalendarHeart, PartyPopper } from "lucide-react";
import { daysUntil, HolidayList } from "@/components/holidays/HolidayList";
import { HolidayCalendar } from "@/components/holidays/HolidayCalendar";
import { HolidayDialog } from "@/components/holidays/HolidayDialog";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { StatGrid } from "@/components/ui/StatGrid";
import { Tabs } from "@/components/ui/Tabs";
import { requireUser } from "@/lib/auth";
import { canManage } from "@/lib/config";
import { collections } from "@/lib/db";
import { bangkokDate, isMonth } from "@/lib/format";

export const metadata = { title: "วันหยุดบริษัท | HR Dashboard" };

export default async function HolidaysPage({ searchParams }: PageProps<"/holidays">) {
  const me = await requireUser();
  const canEdit = canManage(me.role);
  const { year: rawYear, month: rawMonth, view: rawView } = await searchParams;
  const today = bangkokDate();
  const thisYear = Number(today.slice(0, 4));
  const view = rawView === "list" ? "list" : "calendar";
  const monthOk = isMonth(rawMonth) && Math.abs(Number(rawMonth.slice(0, 4)) - thisYear) <= 5;
  const month = monthOk ? (rawMonth as string) : today.slice(0, 7);
  const yearOk = /^\d{4}$/.test(String(rawYear)) && Math.abs(Number(rawYear) - thisYear) <= 5;
  const year = view === "calendar" ? Number(month.slice(0, 4)) : yearOk ? Number(rawYear) : thisYear;

  const { holidays } = await collections();
  // Fetch a little beyond the year so calendar cells from the neighbouring months show their holidays too.
  const fetched = (await holidays.find({ _id: { $gte: `${year - 1}-12-01`, $lte: `${year + 1}-01-31` } }).sort({ _id: 1 }).toArray()).map((h) => ({ date: h._id, name: h.name }));
  const list = fetched.filter((h) => h.date.startsWith(`${year}-`));
  const passed = list.filter((h) => h.date < today).length;
  const next = list.find((h) => h.date >= today);

  return (
    <>
      <PageHeader title="วันหยุดบริษัท" description="กำหนดวันหยุดประจำปีของบริษัท เช่น วันหยุดนักขัตฤกษ์และวันหยุดพิเศษ ใช้กับทุกสาขา" actions={canEdit ? <HolidayDialog defaultYear={year} /> : undefined} />
      <StatGrid>
        <StatCard icon={CalendarHeart} tone="brand" label={`วันหยุดทั้งปี ${year + 543}`} value={`${list.length} วัน`} hint="ที่กำหนดไว้ในปีนี้" />
        <StatCard icon={CalendarCheck} label="ผ่านไปแล้ว" value={`${passed} วัน`} hint="นับถึงวันนี้" />
        <StatCard icon={CalendarClock} tone="success" label="ยังไม่ถึง" value={`${list.length - passed} วัน`} hint="ที่เหลือในปีนี้" />
        <StatCard icon={PartyPopper} tone="warning" label="วันหยุดถัดไป" value={next ? (daysUntil(next.date, today) === 0 ? "วันนี้" : `อีก ${daysUntil(next.date, today)} วัน`) : "-"} hint={next?.name ?? "ไม่มีวันหยุดที่เหลือ"} />
      </StatGrid>
      <div style={{ height: 20 }} />
      <Tabs
        label="รูปแบบการแสดงผล"
        active={view}
        items={[
          { key: "calendar", label: "ปฏิทิน", href: `/holidays?view=calendar&month=${view === "calendar" ? month : today.slice(0, 7)}` },
          { key: "list", label: "รายการ", href: `/holidays?view=list&year=${year}` },
        ]}
      />
      {view === "calendar" ? (
        <HolidayCalendar month={month} today={today} canEdit={canEdit} holidays={fetched} />
      ) : (
        <>
          <Tabs label="เลือกปี" active={String(year)} items={[year - 1, year, year + 1].map((y) => ({ key: String(y), label: `ปี ${y + 543}`, href: `/holidays?view=list&year=${y}` }))} />
          <HolidayList year={year} canEdit={canEdit} holidays={list} />
        </>
      )}
    </>
  );
}

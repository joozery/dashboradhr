// Loads the sample branches/employees into MongoDB (only inserts missing ones, never overwrites).
import { readFileSync } from "node:fs";
import { MongoClient } from "mongodb";

const data = JSON.parse(readFileSync(new URL("./seed-data.json", import.meta.url), "utf8"));
const client = new MongoClient(process.env.MONGODB_URI!);
await client.connect();
const db = client.db(process.env.MONGODB_DB ?? "tyrespacehr");
for (const { id, ...b } of data.branches) await db.collection("branches").updateOne({ _id: id }, { $setOnInsert: b }, { upsert: true });
for (const { id, idCardMasked, bank, ...e } of data.employees) {
  await db.collection("employees").updateOne({ _id: id }, { $setOnInsert: { ...e, active: true } }, { upsert: true });
}
await db.collection("employees").createIndex({ code: 1 }, { unique: true });
// Sample leave requests, dated relative to today (inserted once; ids are fixed).
const today = new Date(Date.now() + 7 * 3600e3);
const day = (offset: number) => new Date(today.getTime() + offset * 86400e3).toISOString().slice(0, 10);
const samples = [
  { _id: "lv-sample-1", employee: "e1", type: "sick", startDate: day(-1), endDate: day(1), days: 3, reason: "ไข้หวัดใหญ่ มีใบรับรองแพทย์", status: "approved", createdAt: new Date(today.getTime() - 2 * 86400e3).toISOString(), decidedBy: "hr", decidedAt: new Date(today.getTime() - 2 * 86400e3).toISOString() },
  { _id: "lv-sample-2", employee: "e3", type: "annual", startDate: day(10), endDate: day(12), days: 3, reason: "เดินทางต่างจังหวัด", status: "pending", createdAt: new Date(today.getTime() - 86400e3).toISOString() },
  { _id: "lv-sample-3", employee: "e5", type: "personal", startDate: day(3), endDate: day(3), days: 1, reason: "ธุระส่วนตัวที่ที่ว่าการอำเภอ", status: "pending", createdAt: new Date().toISOString() },
  { _id: "lv-sample-4", employee: "e2", type: "personal", startDate: day(-20), endDate: day(-19), days: 2, reason: "งานแต่งงานญาติ", status: "rejected", createdAt: new Date(today.getTime() - 25 * 86400e3).toISOString(), decidedBy: "hr", decidedAt: new Date(today.getTime() - 24 * 86400e3).toISOString(), decisionNote: "ช่วงนั้นสาขาขาดคน" },
];
for (const { _id, ...l } of samples) await db.collection("leaves").updateOne({ _id } as never, { $setOnInsert: l }, { upsert: true });
await db.collection("leaves").createIndex({ employee: 1, startDate: -1 });
await db.collection("leaves").createIndex({ status: 1 });
console.log(`seeded ${data.branches.length} branches, ${data.employees.length} employees`);
await client.close();

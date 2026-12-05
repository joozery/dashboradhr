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
console.log(`seeded ${data.branches.length} branches, ${data.employees.length} employees`);
await client.close();

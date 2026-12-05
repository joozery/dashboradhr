import "server-only";
import { MongoClient, type Db } from "mongodb";
import type { Role } from "./config";

export type UserDoc = { _id: string; name: string; role: Role; passwordHash: string };
export type BranchDoc = { _id: string; name: string; commissionRate: number };
export type EmployeeDoc = {
  _id: string;
  code: string;
  prefix: string;
  firstName: string;
  lastName: string;
  nickname: string;
  position: string;
  branchId: string;
  startDate: string;
  salary: number;
  positionAllowance: number;
  phone: string;
  dayOff: number;
  active: boolean;
};
/** Written by the employee app. `employee` is the EmployeeDoc _id; timestamps are ISO strings. */
export type PunchDoc = { employee: string; date: string; checkIn: string; checkOut: string | null };

const cache = globalThis as typeof globalThis & { hrDashboardMongo?: Promise<Db> };

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  const client = new MongoClient(uri, { appName: "hr-dashboard" });
  await client.connect();
  return client.db(process.env.MONGODB_DB ?? "tyrespacehr");
}

export function mongo() {
  cache.hrDashboardMongo ??= connect().catch((error) => {
    cache.hrDashboardMongo = undefined;
    throw error;
  });
  return cache.hrDashboardMongo;
}

export async function collections() {
  const db = await mongo();
  return {
    users: db.collection<UserDoc>("dashboardUsers"),
    branches: db.collection<BranchDoc>("branches"),
    employees: db.collection<EmployeeDoc>("employees"),
    punches: db.collection<PunchDoc>("punches"),
  };
}

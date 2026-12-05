// npm run create-user -- <username> "<display name>" <hr|executive> [password]
import { randomBytes } from "node:crypto";
import { MongoClient } from "mongodb";
import { hashPassword } from "../src/lib/password.ts";

const [username, name, role, given] = process.argv.slice(2);
if (!username || !name || (role !== "hr" && role !== "executive")) {
  console.error('Usage: npm run create-user -- <username> "<display name>" <hr|executive> [password]');
  process.exit(1);
}
const password = given ?? randomBytes(9).toString("base64url");
const client = new MongoClient(process.env.MONGODB_URI!);
await client.connect();
const users = client.db(process.env.MONGODB_DB ?? "tyrespacehr").collection<{ _id: string }>("dashboardUsers");
await users.updateOne({ _id: username.toLowerCase() }, { $set: { name, role, passwordHash: hashPassword(password) } }, { upsert: true });
console.log(`user "${username.toLowerCase()}" (${role}) saved${given ? "" : `\ngenerated password: ${password}`}`);
await client.close();

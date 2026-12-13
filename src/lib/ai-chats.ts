import "server-only";
import { randomBytes } from "node:crypto";
import { collections } from "./db";

const KEEP_DAYS = 30;
const MAX_MESSAGES = 60;

/** Chats of one user, newest first. Chats untouched for 30 days are deleted here (no separate cleanup job). */
export async function listChats(user: string) {
  const { aiChats } = await collections();
  await aiChats.deleteMany({ updatedAt: { $lt: new Date(Date.now() - KEEP_DAYS * 86400e3).toISOString() } });
  const rows = await aiChats.find({ user }, { projection: { title: 1, updatedAt: 1 } }).sort({ updatedAt: -1 }).limit(40).toArray();
  return rows.map((c) => ({ id: c._id, title: c.title, updatedAt: c.updatedAt }));
}

/** Only the owner can read a chat. */
export async function loadChat(user: string, id: string) {
  const { aiChats } = await collections();
  return aiChats.findOne({ _id: id, user });
}

/** Appends one question/answer pair, creating the chat on the first one. Returns the chat id. */
export async function saveTurn(user: string, chatId: string | null, question: string, answerRaw: string) {
  const { aiChats } = await collections();
  const now = new Date().toISOString();
  const add = [{ role: "user" as const, content: question, at: now }, { role: "assistant" as const, content: answerRaw, at: now }];
  if (chatId) {
    const r = await aiChats.updateOne({ _id: chatId, user }, { $push: { messages: { $each: add, $slice: -MAX_MESSAGES } }, $set: { updatedAt: now } });
    if (r.matchedCount) return chatId;
  }
  const id = `c${Date.now().toString(36)}${randomBytes(3).toString("hex")}`;
  await aiChats.insertOne({ _id: id, user, title: question.slice(0, 60), messages: add, createdAt: now, updatedAt: now });
  return id;
}

export async function deleteChat(user: string, id: string) {
  const { aiChats } = await collections();
  await aiChats.deleteOne({ _id: id, user });
}

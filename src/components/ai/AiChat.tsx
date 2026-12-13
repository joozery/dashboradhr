"use client";

import { MessageSquarePlus, Send, Sparkles, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { askEmployeeData, deleteAiChat, listAiChats, loadAiChat, type ChatMessage } from "@/app/(app)/ai/actions";
import { useConfirm } from "@/components/feedback/FeedbackProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";

type ChatItem = { id: string; title: string; updatedAt: string };

const SUGGESTIONS = [
  "ใครมาสายบ่อยที่สุดเดือนนี้ 5 อันดับแรก",
  "ใครขาดงานเดือนนี้บ้าง",
  "เปรียบเทียบการมาสายเดือนนี้กับเดือนก่อน",
  "ใครใช้สิทธิ์ลาป่วยใกล้เต็มแล้ว",
  "สรุปงานที่เกินกำหนดแยกรายคน",
  "ใครมีใบเตือนหรือผลประเมินต่ำล่าสุด",
];

const day = (iso: string) => new Date(iso).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short" });

export function AiChat({ configured, used, limit, chats: initial }: { configured: boolean; used: number; limit: number; chats: ChatItem[] }) {
  const confirm = useConfirm();
  const [chats, setChats] = useState(initial);
  const [chatId, setChatId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [calls, setCalls] = useState(used);
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [turns, pending]);

  const refreshList = async () => setChats(await listAiChats());

  const openChat = (id: string) => start(async () => { setError(""); setChatId(id); setTurns(await loadAiChat(id)); });
  const newChat = () => { setChatId(null); setTurns([]); setError(""); };

  const send = (q: string) => {
    const question = q.trim();
    if (!question || pending) return;
    setError(""); setText("");
    setTurns((t) => [...t, { role: "user", content: question }]);
    start(async () => {
      const r = await askEmployeeData(chatId, question);
      if (r.error) { setError(r.error); return; }
      setChatId(r.chatId ?? null);
      setTurns((t) => [...t, { role: "assistant", content: r.answer ?? "" }]);
      setCalls((c) => c + 1);
      await refreshList();
    });
  };

  const remove = async (c: ChatItem) => {
    if (!(await confirm({ title: "ลบการสนทนานี้?", description: `"${c.title}" จะถูกลบถาวร`, confirmLabel: "ลบ", tone: "danger" }))) return;
    await deleteAiChat(c.id);
    if (chatId === c.id) newChat();
    await refreshList();
  };

  if (!configured) return <Card title="ยังไม่ได้ตั้งค่า AI"><p className="muted" style={{ margin: 0 }}>ผู้บริหารตั้งค่า API key ได้ที่ ตั้งค่า › เชื่อมต่อ / API แล้วกลับมาใช้หน้านี้</p></Card>;

  return (
    <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", alignItems: "start" }}>
      <Card title="การสนทนา" description="เก็บไว้ 30 วัน เห็นเฉพาะของคุณ" action={<Button variant="secondary" size="sm" onClick={newChat}><MessageSquarePlus size={14} />แชทใหม่</Button>}>
        {chats.length === 0 ? <p className="muted" style={{ margin: 0 }}>ยังไม่มีประวัติการสนทนา</p> : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 4, maxHeight: "55vh", overflowY: "auto" }}>
            {chats.map((c) => (
              <li key={c.id} style={{ display: "flex", alignItems: "center", gap: 4, borderRadius: 10, background: c.id === chatId ? "var(--brand-soft)" : undefined }}>
                <button type="button" onClick={() => openChat(c.id)} style={{ flex: 1, textAlign: "left", padding: "8px 10px", background: "none", border: 0, cursor: "pointer", minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.title}</div>
                  <div className="muted" style={{ fontSize: 12 }}>{day(c.updatedAt)}</div>
                </button>
                <button type="button" aria-label="ลบการสนทนา" onClick={() => void remove(c)} style={{ background: "none", border: 0, cursor: "pointer", padding: 8, color: "var(--muted)" }}><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div style={{ gridColumn: "span 2", minWidth: 0 }}>
        <Card title="แชทถามข้อมูล" description={`ใช้โควตา AI ${calls}${limit > 0 ? ` / ${limit}` : ""} ครั้งในเดือนนี้ (ทุกคำถามนับ 1 ครั้ง)`}>
          <div style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "grid", gap: 10, minHeight: 220, maxHeight: "55vh", overflowY: "auto", paddingRight: 4 }}>
              {turns.length === 0 && !pending && (
                <div>
                  <p className="muted" style={{ marginTop: 0 }}>ลองถามเช่น</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {SUGGESTIONS.map((s) => <Button key={s} variant="secondary" size="sm" disabled={pending} onClick={() => send(s)}>{s}</Button>)}
                  </div>
                </div>
              )}
              {turns.map((t, i) => (
                <div key={i} style={{ justifySelf: t.role === "user" ? "end" : "start", maxWidth: "85%", padding: "10px 14px", borderRadius: 14, whiteSpace: "pre-wrap", lineHeight: 1.6, background: t.role === "user" ? "var(--brand-soft)" : "var(--bg)", border: "1px solid var(--border)" }}>
                  {t.role === "assistant" && <div className="muted" style={{ fontSize: 12, marginBottom: 4, display: "flex", gap: 4, alignItems: "center" }}><Sparkles size={12} />AI</div>}
                  {t.content}
                </div>
              ))}
              {pending && <div className="muted" style={{ justifySelf: "start" }}>กำลังประมวลผล…</div>}
              <div ref={end} />
            </div>
            {error && <p role="alert" style={{ margin: 0, color: "var(--danger)" }}>{error}</p>}
            <form onSubmit={(e) => { e.preventDefault(); send(text); }} style={{ display: "flex", gap: 8 }}>
              <div style={{ flex: 1 }}><Input value={text} onChange={(e) => setText(e.target.value)} placeholder="พิมพ์คำถามเกี่ยวกับพนักงาน การลงเวลา การลา งาน…" maxLength={500} disabled={pending} /></div>
              <Button disabled={pending || !text.trim()}><Send size={16} />ส่ง</Button>
            </form>
            <p className="muted" style={{ fontSize: 12, margin: 0 }}>คำตอบจาก AI เป็นข้อเสนอแนะประกอบการตัดสินใจ โปรดตรวจสอบกับข้อมูลจริงก่อนใช้ ข้อมูลที่ AI เห็นเป็นสรุปของวันนี้ เดือนนี้ และเดือนก่อนเท่านั้น</p>
          </div>
        </Card>
      </div>
    </div>
  );
}

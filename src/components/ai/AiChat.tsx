"use client";

import { Send, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { askEmployeeData, type ChatTurn } from "@/app/(app)/ai/actions";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";

const SUGGESTIONS = [
  "ใครมาสายบ่อยที่สุดเดือนนี้ 5 อันดับแรก",
  "ใครขาดงานเดือนนี้บ้าง",
  "เปรียบเทียบการมาสายเดือนนี้กับเดือนก่อน",
  "ใครใช้สิทธิ์ลาป่วยใกล้เต็มแล้ว",
  "สรุปงานที่เกินกำหนดแยกรายคน",
  "ใครมีใบเตือนหรือผลประเมินต่ำล่าสุด",
];

export function AiChat({ configured, used, limit }: { configured: boolean; used: number; limit: number }) {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [calls, setCalls] = useState(used);
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [turns, pending]);

  const send = (q: string) => {
    const question = q.trim();
    if (!question || pending) return;
    setError(""); setText("");
    const history = turns;
    setTurns([...history, { role: "user", content: question }]);
    start(async () => {
      const r = await askEmployeeData(history, question);
      if (r.error) setError(r.error);
      else { setTurns((t) => [...t, { role: "assistant", content: r.answer ?? "" }]); setCalls((c) => c + 1); }
    });
  };

  if (!configured) return <Card title="ยังไม่ได้ตั้งค่า AI"><p className="muted" style={{ margin: 0 }}>ผู้บริหารตั้งค่า API key ได้ที่ ตั้งค่า › เชื่อมต่อ / API แล้วกลับมาใช้หน้านี้</p></Card>;

  return (
    <Card title="แชทถามข้อมูล" description={`ใช้โควตา AI ${calls}${limit > 0 ? ` / ${limit}` : ""} ครั้งในเดือนนี้ (ทุกคำถามนับ 1 ครั้ง)`}>
      <div style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "grid", gap: 10, minHeight: 220, maxHeight: "55vh", overflowY: "auto", paddingRight: 4 }}>
          {turns.length === 0 && (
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
          {pending && <div className="muted" style={{ justifySelf: "start" }}>AI กำลังวิเคราะห์ข้อมูล…</div>}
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
  );
}

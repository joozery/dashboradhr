"use client";

import { useEffect, useRef, useState } from "react";
import type { Seg } from "@/lib/doc-template";
import s from "./DocumentSettings.module.css";

/** A4 sheet scaled to the container width (JS: CSS-only scaling is unreliable in some browsers). */
export function Paper({ children }: { children: React.ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / 793.7);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className={s.paper} ref={wrap}>
      <div className={s.sheet} style={{ transform: `scale(${scale})` }}>{children}</div>
    </div>
  );
}

const tableCell: React.CSSProperties = { border: "1px solid #bbb", padding: "9px 12px" };

export function Letterhead({ name, address, taxId, phone, logo }: { name: string; address: string; taxId: string; phone: string; logo?: string }) {
  const line = [taxId && `เลขประจำตัวผู้เสียภาษี ${taxId}`, phone && `โทร ${phone}`].filter(Boolean).join(" · ");
  return (
    <header style={{ textAlign: "center" }}>
      {logo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={logo} alt="" style={{ display: "block", margin: "0 auto 10px", maxHeight: 70, maxWidth: 220, objectFit: "contain" }} />}
      <div style={{ fontSize: 24, fontWeight: 700 }}>{name}</div>
      <div style={{ fontSize: 14 }}>{address}</div>
      {line && <div style={{ fontSize: 14 }}>{line}</div>}
    </header>
  );
}

export function CertificatePreview({ head, title, paragraphs, signerName, signerTitle, signature }: { head: Parameters<typeof Letterhead>[0]; title: string; paragraphs: Seg[][]; signerName: string; signerTitle: string; signature?: string }) {
  return (
    <Paper>
      <div style={{ fontSize: 19, lineHeight: 2.15 }}>
        <Letterhead {...head} />
        <div style={{ marginTop: 40, textAlign: "right" }}>วันที่ 8 ธันวาคม 2569</div>
        <h1 style={{ margin: "32px 0", textAlign: "center", fontSize: 24, fontWeight: 700 }}>{title}</h1>
        {paragraphs.map((segs, i) => (
          <p key={i} style={{ textIndent: 60, margin: "0 0 10px" }}>{segs.map((x, j) => (x.bold ? <b key={j}>{x.text}</b> : x.text))}</p>
        ))}
        <div style={{ width: 320, marginTop: 110, marginLeft: "auto", textAlign: "center" }}>
          {signature && /* eslint-disable-next-line @next/next/no-img-element */ <img src={signature} alt="" style={{ display: "block", margin: "0 auto -18px", maxHeight: 70, maxWidth: 200, objectFit: "contain" }} />}
          ........................................<br />({signerName})<br />{signerTitle}
        </div>
      </div>
    </Paper>
  );
}

export function SlipPreview({ head, title, footer, receiver, payer, signature }: { head: Parameters<typeof Letterhead>[0]; title: string; footer: string; receiver: string; payer: string; signature?: string }) {
  return (
    <Paper>
      <div style={{ textAlign: "center", marginBottom: 24 }}>
        <Letterhead {...head} />
        <div style={{ fontSize: 21, fontWeight: 700, marginTop: 18 }}>{title}</div>
        <div>ประจำเดือน ธันวาคม 2569</div>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 22 }}>
        <tbody>
          <tr><td style={tableCell}>รหัสพนักงาน: EMP001</td><td style={tableCell}>ชื่อ-สกุล: นายสมชาย ใจดี</td></tr>
          <tr><td style={tableCell}>ตำแหน่ง: พนักงานขาย</td><td style={tableCell}>สาขา: ลาดพร้าว</td></tr>
        </tbody>
      </table>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ background: "#f1f1f1" }}><th style={tableCell}>รายได้</th><th style={{ ...tableCell, textAlign: "right" }}>จำนวนเงิน</th></tr></thead>
          <tbody>
            <tr><td style={tableCell}>เงินเดือน</td><td style={{ ...tableCell, textAlign: "right" }}>15,000.00</td></tr>
            <tr><td style={tableCell}>เบี้ยขยัน</td><td style={{ ...tableCell, textAlign: "right" }}>500.00</td></tr>
          </tbody>
        </table>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr style={{ background: "#f1f1f1" }}><th style={tableCell}>รายการหัก</th><th style={{ ...tableCell, textAlign: "right" }}>จำนวนเงิน</th></tr></thead>
          <tbody>
            <tr><td style={tableCell}>ประกันสังคม</td><td style={{ ...tableCell, textAlign: "right" }}>750.00</td></tr>
            <tr><td style={tableCell}>ภาษีหัก ณ ที่จ่าย</td><td style={{ ...tableCell, textAlign: "right" }}>150.00</td></tr>
          </tbody>
        </table>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: -1 }}>
        <tbody><tr style={{ fontWeight: 700, background: "#f1f1f1" }}><td style={tableCell}>เงินได้สุทธิ</td><td style={{ ...tableCell, textAlign: "right", fontSize: 21 }}>14,600.00 บาท</td></tr></tbody>
      </table>
      <div style={{ marginTop: 90, display: "flex", justifyContent: "space-between", fontSize: 16 }}>
        <div style={{ textAlign: "center" }}>........................................<br />{receiver}</div>
        <div style={{ textAlign: "center", position: "relative" }}>
          {signature && /* eslint-disable-next-line @next/next/no-img-element */ <img src={signature} alt="" style={{ position: "absolute", left: "50%", bottom: "100%", transform: "translateX(-50%)", marginBottom: -26, maxHeight: 70, maxWidth: 200, objectFit: "contain" }} />}
          ........................................<br />{payer}
        </div>
      </div>
      <div style={{ marginTop: 40, fontSize: 13, color: "#666" }}>{footer}</div>
    </Paper>
  );
}

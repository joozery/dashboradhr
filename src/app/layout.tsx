import type { Metadata } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import { FeedbackProvider } from "@/components/feedback/FeedbackProvider";
import { MotionProvider } from "@/components/motion/MotionProvider";
import "./globals.css";

const noto = Noto_Sans_Thai({ variable: "--font-noto-thai", subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = { title: "Tyre Space HR Dashboard", description: "ระบบจัดการข้อมูลสำหรับ HR และผู้บริหาร" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={noto.variable}>
      <body><MotionProvider><FeedbackProvider>{children}</FeedbackProvider></MotionProvider></body>
    </html>
  );
}

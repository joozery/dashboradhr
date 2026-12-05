import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getCurrentUser } from "@/lib/auth";
import s from "./login.module.css";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <main className={s.page}>
      <section className={s.brandPanel}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.logo} src="/tyre-space-logo-inverse.svg" alt="Tyre Space" width={260} height={73} />
        <div>
          <h2 className={s.headline}>จัดการงานบุคคล<br />ในที่เดียว</h2>
          <p className={s.sub}>ดูข้อมูลพนักงาน การลงเวลา และภาพรวมของทุกสาขา แบบเรียลไทม์</p>
        </div>
      </section>
      <section className={s.formPanel}>
        <LoginForm />
      </section>
    </main>
  );
}

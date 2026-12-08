import { FileText } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { EMPLOYEE_DOC_KINDS } from "@/lib/config";
import type { EmployeeFileDoc } from "@/lib/db";
import { DeleteDocumentButton, UploadDocumentDialog } from "./EmployeeDocumentActions";
import s from "./EmployeeDocuments.module.css";

const size = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

export function EmployeeDocuments({ employeeId, documents, canEdit }: { employeeId: string; documents: EmployeeFileDoc[]; canEdit: boolean }) {
  return (
    <Card title="เอกสารพนักงาน" description="สัญญาจ้าง สำเนาบัตร วุฒิการศึกษา (เห็นเฉพาะ HR และผู้บริหาร)" action={canEdit ? <UploadDocumentDialog employeeId={employeeId} /> : undefined}>
      {documents.length === 0 ? (
        <EmptyState title="ยังไม่มีเอกสาร" description={canEdit ? "กด “เพิ่มเอกสาร” เพื่ออัปโหลดไฟล์" : undefined} />
      ) : (
        <ul className={s.list}>
          {documents.map((d) => (
            <li key={d.id}>
              <FileText size={20} className={s.icon} aria-hidden />
              <div className={s.text}>
                <a href={`/employees/${employeeId}/file/${d.id}`} target="_blank" rel="noreferrer" className={s.title}>{d.title}</a>
                <span className={s.sub}>{EMPLOYEE_DOC_KINDS[d.kind]} · {d.file.name} · {size(d.file.size)} · {d.uploadedAt.slice(0, 10)}</span>
              </div>
              {canEdit && <DeleteDocumentButton employeeId={employeeId} docId={d.id} title={d.title} />}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

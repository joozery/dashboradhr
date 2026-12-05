import { Badge, type Tone } from "@/components/ui/Badge";
import { LEAVE_STATUS_LABEL, type LeaveStatus } from "@/lib/config";

const TONE: Record<LeaveStatus, Tone> = { pending: "warning", approved: "success", rejected: "danger" };

/** Pending / approved / rejected badge, shared by leave and requests. */
export function DecisionBadge({ status }: { status: LeaveStatus }) {
  return <Badge tone={TONE[status]}>{LEAVE_STATUS_LABEL[status]}</Badge>;
}

import type { InquiryStatus } from "../../lib/inquiryApi";

const STATUS_LABELS: Record<InquiryStatus, string> = {
  unanswered: "未対応",
  in_progress: "対応中",
  closed: "完了",
};

const STATUS_CLASS_NAMES: Record<InquiryStatus, string> = {
  unanswered: "bg-warning text-dark",
  in_progress: "bg-primary",
  closed: "bg-secondary",
};

export default function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  return <span className={`badge ${STATUS_CLASS_NAMES[status]}`}>{STATUS_LABELS[status]}</span>;
}

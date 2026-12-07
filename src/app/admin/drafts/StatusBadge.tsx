import type { DraftStatus } from "@/lib/drafts/types";

const styles: Record<DraftStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  approved: "bg-emerald-100 text-emerald-900",
  rejected: "bg-rose-100 text-rose-900",
};
const labels: Record<DraftStatus, string> = { pending: "Menunggu tinjauan", approved: "Disetujui", rejected: "Ditolak" };

export function StatusBadge({ status }: { status: DraftStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}>{labels[status]}</span>;
}

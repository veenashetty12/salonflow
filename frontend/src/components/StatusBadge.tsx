import { CheckCircle2, Clock, XCircle, Ban, Sparkles } from "lucide-react";
import type { AppointmentStatus } from "@/lib/types";

const STATUS_META: Record<
  AppointmentStatus,
  { label: string; classes: string; Icon: typeof Clock }
> = {
  PENDING: {
    label: "Pending",
    classes: "bg-amber-50 text-amber-800 border-amber-200",
    Icon: Clock,
  },
  CONFIRMED: {
    label: "Confirmed",
    classes: "bg-sage-light text-sage border-sage/30",
    Icon: CheckCircle2,
  },
  COMPLETED: {
    label: "Completed",
    classes: "bg-beige text-charcoal border-sand",
    Icon: Sparkles,
  },
  REJECTED: {
    label: "Rejected",
    classes: "bg-red-50 text-red-700 border-red-200",
    Icon: XCircle,
  },
  CANCELLED: {
    label: "Cancelled",
    classes: "bg-stone-100 text-warmgrey border-stone-200",
    Icon: Ban,
  },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const { label, classes, Icon } = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function StatCard({
  icon: Icon,
  label,
  value,
  delta,
  tone = "sky",
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  delta?: { value: string; positive: boolean };
  tone?: "sky" | "land" | "amber" | "violet" | "rose";
}) {
  const tones: Record<string, string> = {
    sky: "bg-hexagon-sky/15 text-hexagon-sky",
    land: "bg-hexagon-land/15 text-hexagon-land",
    amber: "bg-amber-500/15 text-amber-400",
    violet: "bg-violet-500/15 text-violet-400",
    rose: "bg-rose-500/15 text-rose-400",
  };

  return (
    <div className="card-surface rounded-xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className={cn("h-8 w-8 rounded-lg flex items-center justify-center", tones[tone])}>
          <Icon className="h-4 w-4" />
        </span>
        {delta && (
          <span className={cn("text-xs font-medium", delta.positive ? "text-emerald-400" : "text-red-400")}>
            {delta.positive ? "↑" : "↓"} {delta.value}
          </span>
        )}
      </div>
      <div>
        <p className="text-2xl font-semibold text-white">{value}</p>
        <p className="text-xs text-slate-400 mt-0.5">{label}</p>
      </div>
    </div>
  );
}

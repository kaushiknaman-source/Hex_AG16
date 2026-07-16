import { CheckCircle2, Circle, XCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function CaseTimeline({ stages, currentStage }: { stages: any[]; currentStage: string }) {
  const order = ["case_created", "manager_review", "hrbp_review", "letter_generation", "email_sent", "closed"];
  const sorted = [...stages].sort((a, b) => order.indexOf(a.stage_key) - order.indexOf(b.stage_key));

  return (
    <ol className="space-y-0">
      {sorted.map((s, i) => {
        const isLast = i === sorted.length - 1;
        const Icon = s.status === "completed" ? CheckCircle2 : s.status === "rejected" ? XCircle : s.status === "in_progress" ? Loader2 : Circle;
        const color =
          s.status === "completed" ? "text-emerald-400" : s.status === "rejected" ? "text-red-400" : s.status === "in_progress" ? "text-hexagon-sky" : "text-slate-600";

        return (
          <li key={s.stage_key} className="flex gap-3">
            <div className="flex flex-col items-center">
              <Icon className={cn("h-5 w-5", color, s.status === "in_progress" && "animate-spin")} />
              {!isLast && <span className="w-px flex-1 bg-hexagon-border my-1" />}
            </div>
            <div className="pb-6">
              <p className={cn("text-sm", s.status === "pending" ? "text-slate-500" : "text-white")}>
                {s.stage_key.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase())}
              </p>
              {s.comments && <p className="text-xs text-slate-500 mt-0.5">{s.comments}</p>}
              {s.completed_at && <p className="text-[11px] text-slate-600 mt-0.5">{new Date(s.completed_at).toLocaleString()}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

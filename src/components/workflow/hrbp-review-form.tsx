"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function HrbpReviewForm({ caseId, managerRecommendation, onSubmitted }: { caseId: string; managerRecommendation?: string; onSubmitted: () => void }) {
  const [decision, setDecision] = useState<"approve" | "reject" | "modify">("approve");
  const [modifiedRecommendation, setModifiedRecommendation] = useState<"confirm" | "extend_probation">("confirm");
  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setSubmitting(true);
    setError(null);
    const res = await fetch(`/api/workflows/confirmation/${caseId}/hrbp-review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        comments: comments || undefined,
        modifiedRecommendation: decision === "modify" ? modifiedRecommendation : undefined,
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Failed to submit HRBP decision.");
      return;
    }
    onSubmitted();
  }

  return (
    <div className="space-y-4">
      {managerRecommendation && (
        <p className="text-xs text-slate-400">
          Manager recommendation: <span className="text-white font-medium">{managerRecommendation.replace("_", " ")}</span>
        </p>
      )}
      <div className="flex gap-2">
        {(["approve", "modify", "reject"] as const).map((d) => (
          <button
            key={d}
            onClick={() => setDecision(d)}
            className={`flex-1 rounded-lg border px-3 py-2 text-sm capitalize ${
              decision === d
                ? d === "approve"
                  ? "border-hexagon-land bg-hexagon-land/10 text-hexagon-land"
                  : d === "reject"
                  ? "border-red-500 bg-red-500/10 text-red-400"
                  : "border-amber-500 bg-amber-500/10 text-amber-400"
                : "border-hexagon-border text-slate-300"
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {decision === "modify" && (
        <div>
          <label className="text-xs text-slate-400 mb-1 block">Modified recommendation</label>
          <div className="flex gap-2">
            <button
              onClick={() => setModifiedRecommendation("confirm")}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm ${modifiedRecommendation === "confirm" ? "border-hexagon-land bg-hexagon-land/10 text-hexagon-land" : "border-hexagon-border text-slate-300"}`}
            >
              Confirm Employment
            </button>
            <button
              onClick={() => setModifiedRecommendation("extend_probation")}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm ${modifiedRecommendation === "extend_probation" ? "border-amber-500 bg-amber-500/10 text-amber-400" : "border-hexagon-border text-slate-300"}`}
            >
              Extend Probation
            </button>
          </div>
        </div>
      )}

      <div>
        <label className="text-xs text-slate-400 mb-1 block">Comments (optional)</label>
        <Textarea rows={3} value={comments} onChange={(e) => setComments(e.target.value)} />
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      <Button onClick={submit} disabled={submitting} className="w-full">
        {submitting ? "Submitting…" : "Submit Decision"}
      </Button>
    </div>
  );
}

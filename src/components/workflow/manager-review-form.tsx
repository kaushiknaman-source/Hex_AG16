"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles } from "lucide-react";

export function ManagerReviewForm({ caseId, onSubmitted }: { caseId: string; onSubmitted: () => void }) {
  const [recommendation, setRecommendation] = useState<"confirm" | "extend_probation">("confirm");
  const [rating, setRating] = useState(4);
  const [rawNotes, setRawNotes] = useState("");
  const [extensionMonths, setExtensionMonths] = useState(3);
  const [useAi, setUseAi] = useState(true);
  const [aiPreview, setAiPreview] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<{ recommendation: string | null; justification: string } | null>(null);
  const [loadingSuggestion, setLoadingSuggestion] = useState(false);

  async function suggest() {
    if (!rawNotes.trim()) return;
    setLoadingSuggestion(true);
    const res = await fetch("/api/ai/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rawNotes, performanceRating: rating, employeeName: "the employee" }),
    });
    const json = await res.json();
    setAiSuggestion(json);
    setLoadingSuggestion(false);
  }

  async function previewAi() {
    if (!rawNotes.trim()) return;
    setLoadingAi(true);
    const res = await fetch("/api/ai/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: rawNotes }),
    });
    const json = await res.json();
    setAiPreview(json.result ?? null);
    setLoadingAi(false);
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    const res = await fetch(`/api/workflows/confirmation/${caseId}/manager-review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recommendation,
        performanceRating: rating,
        rawNotes,
        extensionMonths: recommendation === "extend_probation" ? extensionMonths : undefined,
        useAiSummary: useAi,
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Failed to submit review.");
      return;
    }
    onSubmitted();
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="text-xs text-slate-400 mb-1 block">Recommendation</label>
        <div className="flex gap-2">
          <button
            onClick={() => setRecommendation("confirm")}
            className={`flex-1 rounded-lg border px-3 py-2 text-sm ${recommendation === "confirm" ? "border-hexagon-land bg-hexagon-land/10 text-hexagon-land" : "border-hexagon-border text-slate-300"}`}
          >
            Confirm Employment
          </button>
          <button
            onClick={() => setRecommendation("extend_probation")}
            className={`flex-1 rounded-lg border px-3 py-2 text-sm ${recommendation === "extend_probation" ? "border-amber-500 bg-amber-500/10 text-amber-400" : "border-hexagon-border text-slate-300"}`}
          >
            Extend Probation
          </button>
        </div>
      </div>

      {recommendation === "extend_probation" && (
        <div>
          <label className="text-xs text-slate-400 mb-1 block">Extension period (months)</label>
          <input
            type="number"
            min={1}
            max={12}
            value={extensionMonths}
            onChange={(e) => setExtensionMonths(Number(e.target.value))}
            className="h-10 w-24 rounded-lg border border-hexagon-border bg-hexagon-navy px-3 text-sm text-white"
          />
        </div>
      )}

      <div>
        <label className="text-xs text-slate-400 mb-1 block">Performance rating (1–5)</label>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              onClick={() => setRating(n)}
              className={`h-9 w-9 rounded-lg text-sm ${rating === n ? "bg-hexagon-sky text-white" : "bg-hexagon-navy text-slate-400 border border-hexagon-border"}`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs text-slate-400 mb-1 block">Review notes</label>
        <Textarea rows={5} value={rawNotes} onChange={(e) => setRawNotes(e.target.value)} placeholder="Describe performance, strengths, and areas of improvement…" />
        <div className="flex items-center gap-4 mt-2">
          <button
            onClick={previewAi}
            disabled={loadingAi || !rawNotes.trim()}
            className="inline-flex items-center gap-1.5 text-xs text-hexagon-sky hover:underline disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" /> {loadingAi ? "Summarizing…" : "Preview AI summary"}
          </button>
          <button
            onClick={suggest}
            disabled={loadingSuggestion || !rawNotes.trim()}
            className="inline-flex items-center gap-1.5 text-xs text-hexagon-sky hover:underline disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" /> {loadingSuggestion ? "Analyzing…" : "Suggest recommendation"}
          </button>
        </div>

        {aiPreview && (
          <div className="mt-2 rounded-lg border border-hexagon-sky/30 bg-hexagon-sky/5 p-3 text-xs text-slate-300">
            <p className="text-hexagon-sky font-medium mb-1">AI-generated summary (editable — this is just a preview)</p>
            {aiPreview}
          </div>
        )}

        {aiSuggestion && (
          <div className="mt-2 rounded-lg border border-violet-500/30 bg-violet-500/5 p-3 text-xs text-slate-300">
            <p className="text-violet-400 font-medium mb-1">
              AI suggestion: <span className="capitalize">{aiSuggestion.recommendation?.replace("_", " ") ?? "unclear"}</span> — advisory only, you decide
            </p>
            <p className="mb-2">{aiSuggestion.justification}</p>
            {aiSuggestion.recommendation === "confirm" || aiSuggestion.recommendation === "extend_probation" ? (
              <button
                onClick={() => setRecommendation(aiSuggestion.recommendation as "confirm" | "extend_probation")}
                className="text-violet-400 hover:underline"
              >
                Apply this suggestion
              </button>
            ) : null}
          </div>
        )}
      </div>

      <label className="flex items-center gap-2 text-xs text-slate-400">
        <input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} />
        Attach AI summary to case file on submit
      </label>

      {error && <p className="text-sm text-red-400">{error}</p>}
      <Button onClick={submit} disabled={submitting || !rawNotes.trim()} className="w-full">
        {submitting ? "Submitting…" : "Submit Review"}
      </Button>
    </div>
  );
}

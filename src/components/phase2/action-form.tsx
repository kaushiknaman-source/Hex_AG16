"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Phase2Type = "promotion" | "salary_review" | "transfer" | "exit";

export function Phase2ActionForm({
  workflowType,
  stage,
  caseId,
  onSubmitted,
}: {
  workflowType: Phase2Type;
  stage: string;
  caseId: string;
  onSubmitted: () => void;
}) {
  const [fields, setFields] = useState<Record<string, string>>({ currency: "INR" });
  const [decision, setDecision] = useState<"approve" | "reject">("approve");
  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isManagerStage = stage === "manager_review";
  const set = (key: string, value: string) => setFields((f) => ({ ...f, [key]: value }));

  async function submit() {
    setSubmitting(true);
    setError(null);

    let payload: Record<string, unknown> = {};
    if (workflowType === "promotion" && isManagerStage) {
      payload = { newDesignation: fields.newDesignation, newGrade: fields.newGrade || undefined, effectiveDate: fields.effectiveDate, notes: fields.notes };
    } else if (workflowType === "salary_review" && isManagerStage) {
      payload = { newSalaryAmount: fields.newSalaryAmount, currency: fields.currency || "INR", effectiveDate: fields.effectiveDate, notes: fields.notes };
    } else if (workflowType === "transfer") {
      payload = { newDepartment: fields.newDepartment, newLocation: fields.newLocation || undefined, effectiveDate: fields.effectiveDate, decision, comments: comments || undefined };
    } else if (workflowType === "exit") {
      payload = { lastWorkingDay: fields.lastWorkingDay, exitType: fields.exitType, reason: fields.reason || undefined, decision, comments: comments || undefined };
    } else {
      // promotion/salary_review at hrbp_review stage — just a decision
      payload = { decision, comments: comments || undefined };
    }

    const res = await fetch(`/api/workflows/${workflowType}/${caseId}/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSubmitting(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Failed to submit.");
      return;
    }
    onSubmitted();
  }

  const showDecisionOnly = (workflowType === "promotion" || workflowType === "salary_review") && !isManagerStage;

  return (
    <div className="space-y-4">
      {workflowType === "promotion" && isManagerStage && (
        <>
          <Field label="New Designation"><Input value={fields.newDesignation ?? ""} onChange={(e) => set("newDesignation", e.target.value)} /></Field>
          <Field label="New Grade (optional)"><Input value={fields.newGrade ?? ""} onChange={(e) => set("newGrade", e.target.value)} /></Field>
          <Field label="Effective Date"><Input type="date" value={fields.effectiveDate ?? ""} onChange={(e) => set("effectiveDate", e.target.value)} /></Field>
          <Field label="Notes (optional)"><Textarea rows={3} value={fields.notes ?? ""} onChange={(e) => set("notes", e.target.value)} /></Field>
        </>
      )}

      {workflowType === "salary_review" && isManagerStage && (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Currency"><Input value={fields.currency ?? "INR"} onChange={(e) => set("currency", e.target.value)} /></Field>
            <div className="col-span-2">
              <Field label="New Annual Salary Amount"><Input value={fields.newSalaryAmount ?? ""} onChange={(e) => set("newSalaryAmount", e.target.value)} placeholder="e.g. 1200000" /></Field>
            </div>
          </div>
          <Field label="Effective Date"><Input type="date" value={fields.effectiveDate ?? ""} onChange={(e) => set("effectiveDate", e.target.value)} /></Field>
          <Field label="Notes (optional)"><Textarea rows={3} value={fields.notes ?? ""} onChange={(e) => set("notes", e.target.value)} /></Field>
        </>
      )}

      {workflowType === "transfer" && (
        <>
          <Field label="New Department"><Input value={fields.newDepartment ?? ""} onChange={(e) => set("newDepartment", e.target.value)} /></Field>
          <Field label="New Location (optional)"><Input value={fields.newLocation ?? ""} onChange={(e) => set("newLocation", e.target.value)} /></Field>
          <Field label="Effective Date"><Input type="date" value={fields.effectiveDate ?? ""} onChange={(e) => set("effectiveDate", e.target.value)} /></Field>
        </>
      )}

      {workflowType === "exit" && (
        <>
          <Field label="Last Working Day"><Input type="date" value={fields.lastWorkingDay ?? ""} onChange={(e) => set("lastWorkingDay", e.target.value)} /></Field>
          <Field label="Exit Type"><Input value={fields.exitType ?? ""} onChange={(e) => set("exitType", e.target.value)} placeholder="e.g. Resignation, Termination" /></Field>
          <Field label="Reason (optional)"><Textarea rows={2} value={fields.reason ?? ""} onChange={(e) => set("reason", e.target.value)} /></Field>
        </>
      )}

      {(showDecisionOnly || workflowType === "transfer" || workflowType === "exit") && (
        <div>
          <label className="text-xs text-slate-400 mb-1 block">Decision</label>
          <div className="flex gap-2">
            <button
              onClick={() => setDecision("approve")}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm ${decision === "approve" ? "border-hexagon-land bg-hexagon-land/10 text-hexagon-land" : "border-hexagon-border text-slate-300"}`}
            >
              Approve
            </button>
            <button
              onClick={() => setDecision("reject")}
              className={`flex-1 rounded-lg border px-3 py-2 text-sm ${decision === "reject" ? "border-red-500 bg-red-500/10 text-red-400" : "border-hexagon-border text-slate-300"}`}
            >
              Reject
            </button>
          </div>
        </div>
      )}

      {(showDecisionOnly || workflowType === "transfer" || workflowType === "exit") && (
        <Field label="Comments (optional)"><Textarea rows={2} value={comments} onChange={(e) => setComments(e.target.value)} /></Field>
      )}

      {error && <p className="text-sm text-red-400">{error}</p>}
      <Button onClick={submit} disabled={submitting} className="w-full">
        {submitting ? "Submitting…" : "Submit"}
      </Button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs text-slate-400 mb-1 block">{label}</label>
      {children}
    </div>
  );
}

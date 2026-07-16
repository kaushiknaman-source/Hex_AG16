"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CaseTimeline } from "@/components/workflow/case-timeline";
import { ManagerReviewForm } from "@/components/workflow/manager-review-form";
import { HrbpReviewForm } from "@/components/workflow/hrbp-review-form";
import { formatDate } from "@/lib/utils";
import { FileDown, Mail, Eye, Download } from "lucide-react";

export default function ConfirmationCaseDetail() {
  const params = useParams<{ id: string }>();
  const { data: session } = useSession();
  const role = (session?.user as any)?.role;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missingInfoCheck, setMissingInfoCheck] = useState<string | null>(null);
  const [checkingMissingInfo, setCheckingMissingInfo] = useState(false);
  const [draftText, setDraftText] = useState<string | null>(null);
  const [draftLoading, setDraftLoading] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/workflows/confirmation/${params.id}`);
    const json = await res.json();
    setData(json);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [params.id]);

  async function checkMissingInfo() {
    setCheckingMissingInfo(true);
    setMissingInfoCheck(null);
    const res = await fetch(`/api/ai/detect-missing/${params.id}`, { method: "POST" });
    const json = await res.json().catch(() => ({}));
    setCheckingMissingInfo(false);
    setMissingInfoCheck(json.result ?? json.error ?? "Could not run the check.");
  }

  async function generateLetter() {
    setActionLoading(true);
    setError(null);
    const res = await fetch(`/api/workflows/confirmation/${params.id}/generate-letter`, { method: "POST" });
    setActionLoading(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Failed to generate letter.");
      return;
    }
    load();
  }

  async function previewDraft() {
    setDraftLoading(true);
    setError(null);
    const letterType = data.managerReview?.recommendation === "extend_probation" ? "probation_extension" : "confirmation";
    const res = await fetch(`/api/ai/draft-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeName: employee?.full_name,
        letterType,
        designation: employee?.designation,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setDraftLoading(false);
    if (!res.ok) {
      setError(json.error ?? "Failed to generate draft.");
      return;
    }
    setDraftText(json.result ?? "");
  }

  function downloadDraft() {
    if (!draftText) return;
    const blob = new Blob([draftText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${kase.case_number}-email-draft.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function sendEmail() {
    setActionLoading(true);
    setError(null);
    const res = await fetch(`/api/workflows/confirmation/${params.id}/send-email`, { method: "POST" });
    setActionLoading(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Failed to send email.");
      return;
    }
    load();
  }

  if (loading || !data?.case) {
    return (
      <>
        <Topbar title="Confirmation Case" />
        <main className="flex-1 p-6 text-slate-400 text-sm">Loading case…</main>
      </>
    );
  }

  const kase = data.case;
  const employee = kase.employee;
  const stage = kase.current_stage;

  return (
    <>
      <Topbar title={`Case ${kase.case_number}`} />
      <main className="flex-1 overflow-y-auto p-6 space-y-6">
        <Card>
          <CardContent className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white">{employee?.full_name}</h2>
              <p className="text-sm text-slate-400">
                {employee?.designation} · {employee?.department} · {employee?.employee_code}
              </p>
              <p className="text-xs text-slate-500 mt-1">Confirmation due {formatDate(employee?.confirmation_due_date)}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={kase.status === "completed" ? "success" : kase.status === "rejected" ? "danger" : "default"}>{kase.status}</Badge>
              <Badge tone="info">{stage.replace(/_/g, " ")}</Badge>
            </div>
          </CardContent>
        </Card>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card>
            <CardContent className="p-5">
              <h3 className="text-white font-medium mb-4">Timeline</h3>
              <CaseTimeline stages={kase.stages ?? []} currentStage={stage} />
            </CardContent>
          </Card>

          <div className="lg:col-span-2 space-y-6">
            {stage === "manager_review" && (role === "reporting_manager" || role === "admin") && (
              <Card>
                <CardContent className="p-5">
                  <h3 className="text-white font-medium mb-4">Manager Review</h3>
                  <ManagerReviewForm caseId={params.id} onSubmitted={load} />
                </CardContent>
              </Card>
            )}

            {stage === "hrbp_review" && (role === "hrbp" || role === "admin") && (
              <Card>
                <CardContent className="p-5">
                  <h3 className="text-white font-medium mb-4">HRBP Review</h3>
                  <HrbpReviewForm caseId={params.id} managerRecommendation={data.managerReview?.recommendation} onSubmitted={load} />
                </CardContent>
              </Card>
            )}

            {stage === "letter_generation" && (role === "hr_operations" || role === "admin") && (
              <Card>
                <CardContent className="p-5">
                  <h3 className="text-white font-medium mb-2">Generate Letter</h3>
                  <p className="text-xs text-slate-400 mb-4">
                    Recommendation on file: <span className="text-white">{data.managerReview?.recommendation?.replace("_", " ")}</span>. This
                    will generate both PDF and DOCX using the official letter format.
                  </p>
                  <div className="flex items-center gap-3 mb-3">
                    <Button variant="outline" onClick={checkMissingInfo} disabled={checkingMissingInfo}>
                      {checkingMissingInfo ? "Checking…" : "AI: Check for missing info"}
                    </Button>
                  </div>
                  {missingInfoCheck && (
                    <div className="rounded-lg border border-hexagon-sky/30 bg-hexagon-sky/5 p-3 text-xs text-slate-300 mb-3 whitespace-pre-wrap">
                      {missingInfoCheck}
                    </div>
                  )}
                  <Button onClick={generateLetter} disabled={actionLoading}>
                    {actionLoading ? "Generating…" : "Generate Letter"}
                  </Button>
                </CardContent>
              </Card>
            )}

            {stage === "email_sent" && (role === "hr_operations" || role === "admin") && (
              <Card>
                <CardContent className="p-5">
                  <h3 className="text-white font-medium mb-2">Send Email</h3>
                  <p className="text-xs text-slate-400 mb-4">AI will draft the employee email. You can preview and download the draft before sending.</p>
                  <div className="flex items-center gap-3 mb-3">
                    <Button variant="outline" onClick={previewDraft} disabled={draftLoading}>
                      <Eye className="h-4 w-4 mr-1" /> {draftLoading ? "Drafting…" : "Preview Draft"}
                    </Button>
                    {draftText && (
                      <Button variant="outline" onClick={downloadDraft}>
                        <Download className="h-4 w-4 mr-1" /> Download Draft
                      </Button>
                    )}
                  </div>
                  {draftText && (
                    <div className="rounded-lg border border-hexagon-sky/30 bg-hexagon-sky/5 p-3 text-xs text-slate-300 mb-4 whitespace-pre-wrap max-h-64 overflow-y-auto">
                      {draftText}
                    </div>
                  )}
                  <Button onClick={sendEmail} disabled={actionLoading}>
                    <Mail className="h-4 w-4 mr-1" /> {actionLoading ? "Sending…" : "Send Email"}
                  </Button>
                </CardContent>
              </Card>
            )}

            {data.managerReview && (
              <Card>
                <CardContent className="p-5">
                  <h3 className="text-white font-medium mb-2">Manager Review Details</h3>
                  <dl className="text-sm space-y-1">
                    <div className="flex justify-between"><dt className="text-slate-400">Recommendation</dt><dd className="text-white">{data.managerReview.recommendation.replace("_", " ")}</dd></div>
                    <div className="flex justify-between"><dt className="text-slate-400">Rating</dt><dd className="text-white">{data.managerReview.performance_rating}/5</dd></div>
                  </dl>
                  <p className="text-xs text-slate-400 mt-2 whitespace-pre-wrap">{data.managerReview.raw_notes}</p>
                </CardContent>
              </Card>
            )}

            {data.letters?.length > 0 && (
              <Card>
                <CardContent className="p-5">
                  <h3 className="text-white font-medium mb-3">Generated Letters</h3>
                  <ul className="space-y-2">
                    {data.letters.map((l: any) => (
                      <li key={l.id} className="flex items-center justify-between text-sm">
                        <span className="text-slate-300">{new Date(l.generated_at).toLocaleString()}</span>
                        <span className="flex items-center gap-3">
                          <Badge tone={l.email_status === "sent" ? "success" : "default"}>{l.email_status}</Badge>
                          <FileDown className="h-4 w-4 text-hexagon-sky" />
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </>
  );
}

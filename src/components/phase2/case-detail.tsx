"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CaseTimeline } from "@/components/workflow/case-timeline";
import { Phase2ActionForm } from "@/components/phase2/action-form";
import { formatDate } from "@/lib/utils";
import { Mail } from "lucide-react";

export function Phase2CaseDetail({ workflowType, label, caseId }: { workflowType: string; label: string; caseId: string }) {
  const { data: session } = useSession();
  const role = (session?.user as any)?.role;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/workflows/${workflowType}/${caseId}`);
    const json = await res.json();
    setData(json);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseId]);

  async function generateLetter() {
    setActionLoading(true);
    setError(null);
    const res = await fetch(`/api/workflows/${workflowType}/${caseId}/generate-letter`, { method: "POST" });
    setActionLoading(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Failed to generate letter.");
      return;
    }
    load();
  }

  async function sendEmail() {
    setActionLoading(true);
    setError(null);
    const res = await fetch(`/api/workflows/${workflowType}/${caseId}/send-email`, { method: "POST" });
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
        <Topbar title={label} />
        <main className="flex-1 p-6 text-slate-400 text-sm">Loading case…</main>
      </>
    );
  }

  const kase = data.case;
  const employee = kase.employee;
  const stage = kase.current_stage;
  const stageDef = (kase.workflow_type?.stage_definition ?? []).find((s: any) => s.key === stage);
  const canAct = stageDef && (role === "admin" || role === stageDef.role);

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
            {(stage === "manager_review" || stage === "hrbp_review") && canAct && (
              <Card>
                <CardContent className="p-5">
                  <h3 className="text-white font-medium mb-4">{stage === "manager_review" ? "Manager Review" : "HRBP Review"}</h3>
                  <Phase2ActionForm workflowType={workflowType as any} stage={stage} caseId={caseId} onSubmitted={load} />
                </CardContent>
              </Card>
            )}

            {stage === "letter_generation" && (role === "hr_operations" || role === "admin") && (
              <Card>
                <CardContent className="p-5">
                  <h3 className="text-white font-medium mb-2">Generate Letter</h3>
                  <p className="text-xs text-slate-400 mb-4">This will generate both PDF and DOCX for the {label.toLowerCase()} letter.</p>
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
                  <p className="text-xs text-slate-400 mb-4">AI will draft the employee email.</p>
                  <Button onClick={sendEmail} disabled={actionLoading}>
                    <Mail className="h-4 w-4 mr-1" /> {actionLoading ? "Sending…" : "Send Email"}
                  </Button>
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
                        <Badge tone={l.email_status === "sent" ? "success" : "default"}>{l.email_status}</Badge>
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

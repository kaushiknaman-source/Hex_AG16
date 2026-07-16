"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { FileText, Upload } from "lucide-react";
import { UploadTemplateDialog } from "@/components/templates/upload-template-dialog";

const BUILT_IN = [
  { name: "Confirmation Letter", workflowTypeName: "Employee Confirmation", source: "Built-in — official Hexagon format" },
  { name: "Probation Extension Letter", workflowTypeName: "Probation Extension", source: "Built-in — official Hexagon format" },
];

export default function TemplatesPage() {
  const { data: session } = useSession();
  const role = (session?.user as any)?.role;
  const [templates, setTemplates] = useState<any[]>([]);
  const [workflowTypes, setWorkflowTypes] = useState<{ code: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/templates");
    const json = await res.json();
    setTemplates(json.templates ?? []);
    setWorkflowTypes(json.workflowTypes ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <>
      <Topbar title="Letter Templates" />
      <main className="flex-1 overflow-y-auto p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-slate-400 max-w-2xl">
            Confirmation and Probation Extension render automatically from built-in code — no upload needed. Upload a
            template here for a future letter type (Offer, Appointment, Promotion, etc.) so it's on file and ready
            once that workflow is built.
          </p>
          {(role === "hr_operations" || role === "admin") && (
            <Button onClick={() => setDialogOpen(true)} className="shrink-0">
              <Upload className="h-4 w-4 mr-1" /> Upload Template
            </Button>
          )}
        </div>

        <Card>
          <CardContent className="p-5">
            <Table>
              <THead>
                <TR>
                  <TH>Template</TH>
                  <TH>Workflow Type</TH>
                  <TH>Source</TH>
                  <TH>Status</TH>
                </TR>
              </THead>
              <TBody>
                {BUILT_IN.map((t) => (
                  <TR key={t.name}>
                    <TD className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-hexagon-land" />
                      {t.name}
                    </TD>
                    <TD>{t.workflowTypeName}</TD>
                    <TD className="text-xs text-slate-500">{t.source}</TD>
                    <TD>
                      <Badge tone="success">Live</Badge>
                    </TD>
                  </TR>
                ))}

                {loading && (
                  <TR>
                    <TD colSpan={4} className="text-center text-slate-500 py-6">
                      Loading uploaded templates…
                    </TD>
                  </TR>
                )}
                {!loading && templates.length === 0 && (
                  <TR>
                    <TD colSpan={4} className="text-center text-slate-500 py-6">
                      No uploaded templates yet — upload one above for a Phase 2 letter type.
                    </TD>
                  </TR>
                )}
                {templates.map((t) => (
                  <TR key={t.id}>
                    <TD className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-hexagon-sky" />
                      {t.name}
                    </TD>
                    <TD>{t.workflow_type?.name}</TD>
                    <TD className="text-xs text-slate-500">Uploaded, v{t.version}</TD>
                    <TD>
                      <Badge tone={t.is_active ? "info" : "default"}>{t.is_active ? "On file" : "Inactive"}</Badge>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </main>
      <UploadTemplateDialog open={dialogOpen} onOpenChange={setDialogOpen} onUploaded={load} workflowTypes={workflowTypes} />
    </>
  );
}

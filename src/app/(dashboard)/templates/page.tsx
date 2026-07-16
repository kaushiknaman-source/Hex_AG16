"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { FileText } from "lucide-react";

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/templates")
      .then((r) => r.json())
      .then((j) => setTemplates(j.templates ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Topbar title="Letter Templates" />
      <main className="flex-1 overflow-y-auto p-6 space-y-4">
        <p className="text-sm text-slate-400">
          Confirmation and Probation Extension templates are built into the engine (source: the official Hexagon
          letter formats) and render automatically — no upload needed for those two. This registry is for future
          templates (Offer, Appointment, Promotion, etc.) as they come online.
        </p>
        <Card>
          <CardContent className="p-5">
            <Table>
              <THead>
                <TR><TH>Template</TH><TH>Workflow Type</TH><TH>Version</TH><TH>Status</TH></TR>
              </THead>
              <TBody>
                {loading && <TR><TD colSpan={4} className="text-center text-slate-500 py-8">Loading…</TD></TR>}
                {!loading && templates.length === 0 && (
                  <TR><TD colSpan={4} className="text-center text-slate-500 py-8">No uploaded templates yet.</TD></TR>
                )}
                {templates.map((t) => (
                  <TR key={t.id}>
                    <TD className="flex items-center gap-2"><FileText className="h-4 w-4 text-hexagon-sky" />{t.name}</TD>
                    <TD>{t.workflow_type?.name}</TD>
                    <TD>v{t.version}</TD>
                    <TD><Badge tone={t.is_active ? "success" : "default"}>{t.is_active ? "Active" : "Inactive"}</Badge></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </>
  );
}

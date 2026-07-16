"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { NewCaseDialog } from "@/components/workflow/new-case-dialog";

const stageLabel: Record<string, string> = {
  case_created: "Case Created",
  manager_review: "Manager Review",
  hrbp_review: "HRBP Review",
  letter_generation: "Letter Generation",
  email_sent: "Email Pending",
  closed: "Closed",
};

export default function ConfirmationsPage() {
  const { data: session } = useSession();
  const role = (session?.user as any)?.role;
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/workflows/confirmation");
    const json = await res.json();
    setCases(json.cases ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <>
      <Topbar title="Employee Confirmations" />
      <main className="flex-1 overflow-y-auto p-6 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-400">
            30-day-ahead confirmation review pipeline: Manager Review → HRBP Review → Letter → Email → Closed.
          </p>
          {(role === "hr_operations" || role === "admin") && (
            <Button onClick={() => setDialogOpen(true)}>New Confirmation Case</Button>
          )}
        </div>

        <Card>
          <CardContent className="p-5">
            <Table>
              <THead>
                <TR>
                  <TH>Case #</TH>
                  <TH>Employee</TH>
                  <TH>Department</TH>
                  <TH>Stage</TH>
                  <TH>Status</TH>
                  <TH>Due Date</TH>
                  <TH></TH>
                </TR>
              </THead>
              <TBody>
                {loading && (
                  <TR>
                    <TD colSpan={7} className="text-center text-slate-500 py-8">
                      Loading…
                    </TD>
                  </TR>
                )}
                {!loading && cases.length === 0 && (
                  <TR>
                    <TD colSpan={7} className="text-center text-slate-500 py-8">
                      No confirmation cases yet.
                    </TD>
                  </TR>
                )}
                {cases.map((c) => (
                  <TR key={c.id}>
                    <TD className="font-mono text-xs">{c.case_number}</TD>
                    <TD>
                      <p className="text-white">{c.employee?.full_name}</p>
                      <p className="text-xs text-slate-500">{c.employee?.employee_code}</p>
                    </TD>
                    <TD>{c.employee?.department}</TD>
                    <TD>
                      <Badge tone="info">{stageLabel[c.current_stage] ?? c.current_stage}</Badge>
                    </TD>
                    <TD>
                      <Badge tone={c.status === "completed" ? "success" : c.status === "rejected" ? "danger" : "default"}>
                        {c.status}
                      </Badge>
                    </TD>
                    <TD>{c.due_date ? formatDate(c.due_date) : "—"}</TD>
                    <TD>
                      <Link href={`/confirmations/${c.id}`} className="text-hexagon-sky hover:underline text-xs">
                        Open
                      </Link>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </main>
      <NewCaseDialog open={dialogOpen} onOpenChange={setDialogOpen} onCreated={load} />
    </>
  );
}

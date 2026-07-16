"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/audit-logs")
      .then((r) => r.json())
      .then((j) => setLogs(j.logs ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Topbar title="Audit Logs" />
      <main className="flex-1 overflow-y-auto p-6 space-y-4">
        <p className="text-sm text-slate-400">Immutable trail of every stage transition, review decision, and case action across the platform.</p>
        <Card>
          <CardContent className="p-5">
            <Table>
              <THead>
                <TR><TH>Time</TH><TH>Actor</TH><TH>Action</TH><TH>Entity</TH></TR>
              </THead>
              <TBody>
                {loading && <TR><TD colSpan={4} className="text-center text-slate-500 py-8">Loading…</TD></TR>}
                {!loading && logs.length === 0 && <TR><TD colSpan={4} className="text-center text-slate-500 py-8">No audit entries yet.</TD></TR>}
                {logs.map((l) => (
                  <TR key={l.id}>
                    <TD className="text-xs">{new Date(l.created_at).toLocaleString()}</TD>
                    <TD>{l.actor?.full_name ?? "System"}</TD>
                    <TD className="capitalize">{l.action.replace(/_/g, " ")}</TD>
                    <TD className="text-xs text-slate-500">{l.entity_type} · {l.entity_id?.slice(0, 8)}</TD>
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

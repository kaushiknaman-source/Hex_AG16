"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";
import { Plus, Search } from "lucide-react";
import { AddEmployeeDialog } from "@/components/employees/add-employee-dialog";

export default function EmployeesPage() {
  const { data: session } = useSession();
  const role = (session?.user as any)?.role;
  const [employees, setEmployees] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/employees${query ? `?q=${encodeURIComponent(query)}` : ""}`);
    const json = await res.json();
    setEmployees(json.employees ?? []);
    setLoading(false);
  }

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  return (
    <>
      <Topbar title="Employees" />
      <main className="flex-1 overflow-y-auto p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input placeholder="Search by name, code…" className="pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          {(role === "hr_operations" || role === "admin") && (
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-1" /> Add Employee
            </Button>
          )}
        </div>

        <Card>
          <CardContent className="p-5">
            <Table>
              <THead>
                <TR>
                  <TH>Employee</TH>
                  <TH>Email</TH>
                  <TH>Designation</TH>
                  <TH>Department</TH>
                  <TH>Date of Joining</TH>
                  <TH>Confirmation Due</TH>
                  <TH>Status</TH>
                </TR>
              </THead>
              <TBody>
                {loading && (
                  <TR>
                    <TD colSpan={7} className="text-center text-slate-500 py-8">Loading…</TD>
                  </TR>
                )}
                {!loading && employees.length === 0 && (
                  <TR>
                    <TD colSpan={7} className="text-center text-slate-500 py-8">No employees found.</TD>
                  </TR>
                )}
                {employees.map((e) => (
                  <TR key={e.id}>
                    <TD>
                      <p className="text-white">{e.full_name}</p>
                      <p className="text-xs text-slate-500">{e.employee_code}</p>
                    </TD>
                    <TD className="text-xs text-slate-400">{e.email ?? "—"}</TD>
                    <TD>{e.designation}</TD>
                    <TD>{e.department}</TD>
                    <TD>{formatDate(e.date_of_joining)}</TD>
                    <TD>{formatDate(e.confirmation_due_date)}</TD>
                    <TD>
                      <Badge tone={e.employment_status === "confirmed" ? "success" : e.employment_status === "probation" ? "warning" : "default"}>
                        {e.employment_status}
                      </Badge>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </main>
      <AddEmployeeDialog open={dialogOpen} onOpenChange={setDialogOpen} onCreated={load} />
    </>
  );
}

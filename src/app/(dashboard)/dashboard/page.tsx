import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { supabaseAdmin } from "@/lib/supabase/server";
import { Topbar } from "@/components/layout/topbar";
import { StatCard } from "@/components/dashboard/stat-card";
import { WorkflowDonut } from "@/components/dashboard/workflow-donut";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Users, CalendarClock, ClipboardCheck, ShieldCheck, FileText, CheckCircle2, Plus, Upload, Search, Eye } from "lucide-react";
import { formatDate } from "@/lib/utils";
import Link from "next/link";

async function getDashboardData() {
  const db = supabaseAdmin();
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const endOfMonth = new Date(startOfMonth);
  endOfMonth.setMonth(endOfMonth.getMonth() + 1);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [pendingConfirmations, dueThisMonth, pendingManager, pendingHrbp, lettersToday, completed, pendingCases] = await Promise.all([
    db.from("workflow_cases").select("id", { count: "exact", head: true }).eq("status", "in_progress"),
    db
      .from("employees")
      .select("id", { count: "exact", head: true })
      .gte("confirmation_due_date", startOfMonth.toISOString().slice(0, 10))
      .lt("confirmation_due_date", endOfMonth.toISOString().slice(0, 10)),
    db.from("workflow_cases").select("id", { count: "exact", head: true }).eq("current_stage", "manager_review"),
    db.from("workflow_cases").select("id", { count: "exact", head: true }).eq("current_stage", "hrbp_review"),
    db.from("generated_letters").select("id", { count: "exact", head: true }).gte("generated_at", startOfToday.toISOString()),
    db.from("workflow_cases").select("id", { count: "exact", head: true }).eq("status", "completed"),
    db
      .from("workflow_cases")
      .select("id, case_number, current_stage, priority, due_date, employee:employees(full_name, employee_code, department)")
      .in("status", ["draft", "in_progress"])
      .order("due_date", { ascending: true })
      .limit(6),
  ]);

  const total =
    (pendingManager.count ?? 0) + (pendingHrbp.count ?? 0) + (lettersToday.count ?? 0) + (completed.count ?? 0);

  return {
    stats: {
      pendingConfirmations: pendingConfirmations.count ?? 0,
      dueThisMonth: dueThisMonth.count ?? 0,
      pendingManager: pendingManager.count ?? 0,
      pendingHrbp: pendingHrbp.count ?? 0,
      lettersToday: lettersToday.count ?? 0,
      completed: completed.count ?? 0,
    },
    total,
    pendingCases: pendingCases.data ?? [],
  };
}

const stageLabel: Record<string, string> = {
  case_created: "Case Created",
  manager_review: "Manager Review",
  hrbp_review: "HRBP Review",
  letter_generation: "Letter Generation",
  email_sent: "Email Pending",
  closed: "Closed",
};

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const name = session?.user?.name?.split(" ")[0] ?? "there";
  const { stats, total, pendingCases } = await getDashboardData();

  return (
    <>
      <Topbar title="HEXAGON_AG16 — HR Operations AI" />
      <main className="flex-1 overflow-y-auto p-6 space-y-6">
        <Card className="bg-gradient-to-br from-hexagon-sea to-hexagon-navyLight">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-xs tracking-wider text-hexagon-sky font-medium mb-1">
                HEXAGON · AI-POWERED HR DOCUMENT AUTOMATION PLATFORM
              </p>
              <h2 className="text-2xl font-semibold text-white">Welcome back, {name}</h2>
              <p className="text-sm text-slate-300 mt-1 max-w-md">
                Manage employee lifecycle, approvals and automated HR documentation from one centralized platform.
              </p>
              <Link href="/confirmations">
                <button className="mt-4 inline-flex items-center gap-2 rounded-lg bg-hexagon-sky px-4 py-2 text-sm font-medium text-white hover:bg-hexagon-sky/90">
                  <Plus className="h-4 w-4" /> Start New Workflow
                </button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          <StatCard icon={Users} label="Pending Confirmations" value={stats.pendingConfirmations} tone="sky" />
          <StatCard icon={CalendarClock} label="Employees Due This Month" value={stats.dueThisMonth} tone="amber" />
          <StatCard icon={ClipboardCheck} label="Pending Manager Reviews" value={stats.pendingManager} tone="violet" />
          <StatCard icon={ShieldCheck} label="Pending HRBP Reviews" value={stats.pendingHrbp} tone="violet" />
          <StatCard icon={FileText} label="Letters Generated Today" value={stats.lettersToday} tone="land" />
          <StatCard icon={CheckCircle2} label="Completed Workflows" value={stats.completed} tone="land" />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <Card className="xl:col-span-2">
            <CardContent className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-medium">Pending Approvals</h3>
                <Link href="/confirmations" className="text-xs text-hexagon-sky hover:underline">
                  View All
                </Link>
              </div>
              <Table>
                <THead>
                  <TR>
                    <TH>Employee</TH>
                    <TH>Department</TH>
                    <TH>Stage</TH>
                    <TH>Priority</TH>
                    <TH>Due Date</TH>
                    <TH></TH>
                  </TR>
                </THead>
                <TBody>
                  {pendingCases.length === 0 && (
                    <TR>
                      <TD colSpan={6} className="text-center text-slate-500 py-8">
                        No pending cases. Create one from Confirmations.
                      </TD>
                    </TR>
                  )}
                  {pendingCases.map((c: any) => (
                    <TR key={c.id}>
                      <TD>
                        <p className="text-white">{c.employee?.full_name}</p>
                        <p className="text-xs text-slate-500">{c.employee?.employee_code}</p>
                      </TD>
                      <TD>{c.employee?.department}</TD>
                      <TD>
                        <Badge tone="info">{stageLabel[c.current_stage] ?? c.current_stage}</Badge>
                      </TD>
                      <TD>
                        <Badge tone={c.priority === "high" ? "danger" : c.priority === "medium" ? "warning" : "default"}>
                          {c.priority}
                        </Badge>
                      </TD>
                      <TD>{c.due_date ? formatDate(c.due_date) : "—"}</TD>
                      <TD>
                        <Link href={`/confirmations/${c.id}`} className="text-hexagon-sky hover:underline text-xs inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" /> View
                        </Link>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <h3 className="text-white font-medium mb-4">Workflow Summary</h3>
              <WorkflowDonut
                total={total}
                slices={[
                  { label: "Manager Reviews", value: stats.pendingManager, color: "#00A9E0" },
                  { label: "HRBP Reviews", value: stats.pendingHrbp, color: "#8B5CF6" },
                  { label: "Letters Generated", value: stats.lettersToday, color: "#7AC142" },
                  { label: "Completed", value: stats.completed, color: "#F59E0B" },
                ]}
              />
              <div className="mt-6 space-y-2 border-t border-hexagon-border pt-4">
                <p className="text-xs font-medium text-slate-400 mb-2">Quick Actions</p>
                <Link href="/confirmations" className="flex items-center gap-3 rounded-lg p-2 hover:bg-hexagon-navyLight">
                  <Plus className="h-4 w-4 text-hexagon-sky" />
                  <div>
                    <p className="text-sm text-white">New Confirmation Case</p>
                    <p className="text-xs text-slate-500">Create a new confirmation workflow</p>
                  </div>
                </Link>
                <Link href="/templates" className="flex items-center gap-3 rounded-lg p-2 hover:bg-hexagon-navyLight">
                  <Upload className="h-4 w-4 text-hexagon-sky" />
                  <div>
                    <p className="text-sm text-white">Upload Template</p>
                    <p className="text-xs text-slate-500">Add or update letter templates</p>
                  </div>
                </Link>
                <Link href="/employees" className="flex items-center gap-3 rounded-lg p-2 hover:bg-hexagon-navyLight">
                  <Search className="h-4 w-4 text-hexagon-sky" />
                  <div>
                    <p className="text-sm text-white">Search Employee</p>
                    <p className="text-xs text-slate-500">Search by name, code or department</p>
                  </div>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}

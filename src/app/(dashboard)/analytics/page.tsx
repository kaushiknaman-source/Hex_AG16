"use client";

import { useEffect, useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import { Layers, FileText, Mail, Clock } from "lucide-react";

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch("/api/analytics").then((r) => r.json()).then(setData);
  }, []);

  if (!data) {
    return (
      <>
        <Topbar title="Reports & Analytics" />
        <main className="flex-1 p-6 text-slate-400 text-sm">Loading analytics…</main>
      </>
    );
  }

  const stageChartData = Object.entries(data.byStage ?? {}).map(([stage, count]) => ({
    stage: stage.replace(/_/g, " "),
    count,
  }));

  return (
    <>
      <Topbar title="Reports & Analytics" />
      <main className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={Layers} label="Total Cases" value={data.totalCases} tone="sky" />
          <StatCard icon={FileText} label="Letters Generated" value={data.totalLetters} tone="land" />
          <StatCard icon={Mail} label="Letters Emailed" value={data.lettersSent} tone="violet" />
          <StatCard icon={Clock} label="Avg. Turnaround (days)" value={data.avgTurnaroundDays ?? "—"} tone="amber" />
        </div>

        <Card>
          <CardContent className="p-5">
            <h3 className="text-white font-medium mb-4">Cases by Stage</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2E4A" />
                  <XAxis dataKey="stage" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: "#0F1E36", border: "1px solid #1E2E4A", borderRadius: 8, color: "#fff" }} />
                  <Bar dataKey="count" fill="#00A9E0" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </main>
    </>
  );
}

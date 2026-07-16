"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Phase2NewCaseDialog({
  open,
  onOpenChange,
  onCreated,
  workflowType,
  label,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
  workflowType: string;
  label: string;
}) {
  const [query, setQuery] = useState("");
  const [employees, setEmployees] = useState<any[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(async () => {
      const res = await fetch(`/api/employees${query ? `?q=${encodeURIComponent(query)}` : ""}`);
      const json = await res.json();
      setEmployees(json.employees ?? []);
    }, 250);
    return () => clearTimeout(t);
  }, [query, open]);

  async function submit() {
    if (!selected) return;
    setSubmitting(true);
    setError(null);
    const res = await fetch(`/api/workflows/${workflowType}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId: selected, priority: "medium" }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? `Failed to create ${label.toLowerCase()} case.`);
      return;
    }
    onOpenChange(false);
    onCreated();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-md rounded-xl border border-hexagon-border bg-hexagon-navyLight p-5">
        <h3 className="text-white font-medium mb-3">New {label} Case</h3>
        <Input placeholder="Search employee by name or code…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="mt-3 max-h-56 overflow-y-auto space-y-1">
          {employees.map((e) => (
            <button
              key={e.id}
              onClick={() => setSelected(e.id)}
              className={`w-full text-left rounded-lg px-3 py-2 text-sm ${
                selected === e.id ? "bg-hexagon-sky/20 text-hexagon-sky" : "text-slate-200 hover:bg-hexagon-navy"
              }`}
            >
              {e.full_name} <span className="text-xs text-slate-500">· {e.employee_code} · {e.designation}</span>
            </button>
          ))}
          {employees.length === 0 && <p className="text-xs text-slate-500 px-3 py-2">No matching employees.</p>}
        </div>
        {error && <p className="text-sm text-red-400 mt-2">{error}</p>}
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!selected || submitting}>
            {submitting ? "Creating…" : "Create Case"}
          </Button>
        </div>
      </div>
    </div>
  );
}

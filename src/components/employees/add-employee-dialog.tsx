"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const empty = {
  employeeCode: "",
  fullName: "",
  email: "",
  designation: "",
  department: "",
  divisionFunction: "",
  jobLocation: "",
  dateOfJoining: "",
  probationPeriodMonths: 6,
};

export function AddEmployeeDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (v: boolean) => void; onCreated: () => void }) {
  const [form, setForm] = useState(empty);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, email: form.email || undefined }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Failed to create employee.");
      return;
    }
    setForm(empty);
    onOpenChange(false);
    onCreated();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-lg rounded-xl border border-hexagon-border bg-hexagon-navyLight p-5 max-h-[85vh] overflow-y-auto">
        <h3 className="text-white font-medium mb-4">Add Employee</h3>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Employee Code"><Input value={form.employeeCode} onChange={(e) => set("employeeCode", e.target.value)} /></Field>
          <Field label="Full Name"><Input value={form.fullName} onChange={(e) => set("fullName", e.target.value)} /></Field>
          <Field label="Work Email"><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="employee@hexagon.com" /></Field>
          <Field label="Designation"><Input value={form.designation} onChange={(e) => set("designation", e.target.value)} /></Field>
          <Field label="Department"><Input value={form.department} onChange={(e) => set("department", e.target.value)} /></Field>
          <Field label="Division / Function"><Input value={form.divisionFunction} onChange={(e) => set("divisionFunction", e.target.value)} /></Field>
          <Field label="Job Location"><Input value={form.jobLocation} onChange={(e) => set("jobLocation", e.target.value)} /></Field>
          <Field label="Date of Joining"><Input type="date" value={form.dateOfJoining} onChange={(e) => set("dateOfJoining", e.target.value)} /></Field>
          <Field label="Probation (months)">
            <Input type="number" min={1} max={24} value={form.probationPeriodMonths} onChange={(e) => set("probationPeriodMonths", Number(e.target.value))} />
          </Field>
        </div>
        {error && <p className="text-sm text-red-400 mt-3">{error}</p>}
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} disabled={submitting || !form.employeeCode || !form.fullName}>
            {submitting ? "Saving…" : "Add Employee"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs text-slate-400 mb-1 block">{label}</label>
      {children}
    </div>
  );
}

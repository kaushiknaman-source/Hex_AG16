"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const NOT_UPLOADABLE = new Set(["confirmation", "probation_extension"]);

export function UploadTemplateDialog({
  open,
  onOpenChange,
  onUploaded,
  workflowTypes,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onUploaded: () => void;
  workflowTypes: { code: string; name: string }[];
}) {
  const eligibleTypes = workflowTypes.filter((t) => !NOT_UPLOADABLE.has(t.code));
  const [name, setName] = useState("");
  const [workflowTypeCode, setWorkflowTypeCode] = useState(eligibleTypes[0]?.code ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!file || !name.trim() || !workflowTypeCode) return;
    setSubmitting(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    form.append("name", name.trim());
    form.append("workflowTypeCode", workflowTypeCode);

    const res = await fetch("/api/templates/upload", { method: "POST", body: form });
    setSubmitting(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError(j.error ?? "Failed to upload template.");
      return;
    }
    setName("");
    setFile(null);
    onOpenChange(false);
    onUploaded();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-md rounded-xl border border-hexagon-border bg-hexagon-navyLight p-5">
        <h3 className="text-white font-medium mb-1">Upload Template</h3>
        <p className="text-xs text-slate-500 mb-4">
          For a future letter type (Offer, Appointment, Promotion, etc.). Confirmation and Probation Extension already
          work without this — they're generated from built-in code.
        </p>

        <div className="space-y-3">
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Template name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Standard Offer Letter" />
          </div>

          <div>
            <label className="text-xs text-slate-400 mb-1 block">Letter type</label>
            <select
              value={workflowTypeCode}
              onChange={(e) => setWorkflowTypeCode(e.target.value)}
              className="h-10 w-full rounded-lg border border-hexagon-border bg-hexagon-navy px-3 text-sm text-white"
            >
              {eligibleTypes.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-slate-400 mb-1 block">.docx file</label>
            <input
              type="file"
              accept=".docx"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="w-full text-sm text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-hexagon-sky file:px-3 file:py-1.5 file:text-white"
            />
          </div>
        </div>

        {error && <p className="text-sm text-red-400 mt-3">{error}</p>}

        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={submitting || !file || !name.trim()}>
            {submitting ? "Uploading…" : "Upload"}
          </Button>
        </div>
      </div>
    </div>
  );
}

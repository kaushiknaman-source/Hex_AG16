"use client";

import { useState } from "react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Bot, Sparkles } from "lucide-react";

export default function AiAssistantPage() {
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const [loading, setLoading] = useState(false);

  async function ask() {
    if (!question.trim()) return;
    const q = question;
    setHistory((h) => [...h, { role: "user", text: q }]);
    setQuestion("");
    setLoading(true);
    const res = await fetch("/api/ai/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: q }),
    });
    const json = await res.json();
    setLoading(false);
    setHistory((h) => [...h, { role: "assistant", text: json.answer ?? json.error ?? "No response." }]);
  }

  return (
    <>
      <Topbar title="AI Assistant" />
      <main className="flex-1 overflow-y-auto p-6 space-y-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <Bot className="h-5 w-5 text-hexagon-sky" />
              <h3 className="text-white font-medium">HR Copilot</h3>
            </div>
            <div className="space-y-3 mb-4 max-h-[50vh] overflow-y-auto">
              {history.length === 0 && (
                <p className="text-sm text-slate-500">
                  Ask about workflow status, policy, or how to use the platform — e.g. "What happens if HRBP rejects a confirmation?"
                </p>
              )}
              {history.map((m, i) => (
                <div key={i} className={`rounded-lg p-3 text-sm ${m.role === "user" ? "bg-hexagon-navy text-white ml-8" : "bg-hexagon-sky/10 text-slate-200 mr-8"}`}>
                  {m.text}
                </div>
              ))}
              {loading && <div className="text-xs text-slate-500 flex items-center gap-2"><Sparkles className="h-3.5 w-3.5" /> Thinking…</div>}
            </div>
            <div className="flex gap-2">
              <Textarea rows={2} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask the HR Copilot…" />
              <Button onClick={ask} disabled={loading}>Ask</Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </>
  );
}

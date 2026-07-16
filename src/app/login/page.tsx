"use client";

import { useState } from "react";
import Image from "next/image";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await signIn("credentials", { redirect: false, email, password });
    setLoading(false);
    if (res?.error) {
      setError("Invalid email or password.");
      return;
    }
    router.push("/dashboard");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-hexagon-navy px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <Image src="/hexagon-logo-white.png" alt="Hexagon" width={180} height={64} />
          <p className="mt-3 text-sm text-slate-400">HR Operations AI — Workforce Automation Suite</p>
        </div>
        <form onSubmit={handleSubmit} className="card-surface rounded-xl p-6 space-y-4">
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Work email</label>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@hexagon.com" />
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Password</label>
            <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          {error && <p className="text-sm text-red-400">{error}</p>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </form>
        <p className="text-center text-xs text-slate-500 mt-6">Hexagon Geosystems India Pvt Ltd.</p>
      </div>
    </div>
  );
}

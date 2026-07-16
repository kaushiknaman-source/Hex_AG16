"use client";

import { useSession } from "next-auth/react";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function SettingsPage() {
  const { data: session } = useSession();
  const user = session?.user as any;

  return (
    <>
      <Topbar title="Settings" />
      <main className="flex-1 overflow-y-auto p-6 space-y-6 max-w-2xl">
        <Card>
          <CardContent className="p-5 space-y-4">
            <h3 className="text-white font-medium">Your Profile</h3>
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-hexagon-sky flex items-center justify-center text-lg font-semibold text-white">
                {user?.name?.split(" ").map((p: string) => p[0]).slice(0, 2).join("").toUpperCase()}
              </div>
              <div>
                <p className="text-white font-medium">{user?.name}</p>
                <p className="text-sm text-slate-400">{user?.email}</p>
                <Badge tone="info" className="mt-1 capitalize">{user?.role?.replace("_", " ")}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 space-y-2">
            <h3 className="text-white font-medium mb-2">Platform</h3>
            <p className="text-sm text-slate-400">HEXAGON_AG16 — Intelligent Workforce Automation Suite</p>
            <p className="text-xs text-slate-500">v1.0 · Confirmation workflow live · 9 additional letter types registered for Phase 2</p>
          </CardContent>
        </Card>
      </main>
    </>
  );
}

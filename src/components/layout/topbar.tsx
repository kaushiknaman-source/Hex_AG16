"use client";

import { Bell, HelpCircle, ChevronDown } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { useState } from "react";

export function Topbar({ title }: { title: string }) {
  const { data: session } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const name = session?.user?.name ?? "Guest";
  const role = ((session?.user as any)?.role as string | undefined)?.replace("_", " ") ?? "";
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b border-hexagon-border bg-hexagon-navy/80 backdrop-blur">
      <div className="flex items-center gap-2">
        <span className="h-2 w-24 rounded bg-gradient-to-r from-hexagon-sky to-hexagon-land block absolute top-0 left-64" />
        <h1 className="text-white font-medium text-[15px]">{title}</h1>
      </div>
      <div className="flex items-center gap-4">
        <button className="text-slate-400 hover:text-white transition-colors">
          <Bell className="h-5 w-5" />
        </button>
        <button className="text-slate-400 hover:text-white transition-colors">
          <HelpCircle className="h-5 w-5" />
        </button>
        <div className="relative">
          <button onClick={() => setMenuOpen((v) => !v)} className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-hexagon-sky flex items-center justify-center text-xs font-semibold text-white">
              {initials || "?"}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-sm text-white leading-tight">{name}</p>
              <p className="text-[11px] text-slate-400 leading-tight capitalize">{role}</p>
            </div>
            <ChevronDown className="h-4 w-4 text-slate-400" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-40 rounded-lg border border-hexagon-border bg-hexagon-navyLight shadow-xl py-1 z-20">
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="w-full text-left px-3 py-2 text-sm text-slate-200 hover:bg-hexagon-navy"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

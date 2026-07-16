"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  ArrowRightLeft,
  Award,
  DollarSign,
  LogOut,
  FileText,
  Archive,
  ClipboardCheck,
  UserCog,
  BarChart3,
  Settings,
  Bot,
} from "lucide-react";

const nav = [
  { section: "HR OPERATIONS AI", items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
  {
    section: "EMPLOYEE LIFECYCLE",
    items: [
      { href: "/confirmations", label: "Confirmations", icon: Users },
      { href: "/transfers", label: "Transfers", icon: ArrowRightLeft, planned: true },
      { href: "/promotions", label: "Promotions", icon: Award, planned: true },
      { href: "/salary-reviews", label: "Salary Reviews", icon: DollarSign, planned: true },
      { href: "/exits", label: "Exit Management", icon: LogOut, planned: true },
    ],
  },
  {
    section: "DOCUMENT CENTRE",
    items: [
      { href: "/templates", label: "Letter Templates", icon: FileText },
      { href: "/generated-letters", label: "Generated Letters", icon: Archive },
    ],
  },
  {
    section: "ADMINISTRATION",
    items: [
      { href: "/employees", label: "Employees", icon: UserCog },
      { href: "/analytics", label: "Reports & Analytics", icon: BarChart3 },
      { href: "/audit-logs", label: "Audit Logs", icon: ClipboardCheck },
      { href: "/ai-assistant", label: "AI Assistant", icon: Bot },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-hexagon-border bg-hexagon-navy">
      <div className="flex items-center gap-2 px-5 h-16 border-b border-hexagon-border">
        <Image src="/hexagon-icon-white.png" alt="Hexagon" width={22} height={25} />
        <span className="text-white font-semibold tracking-wide text-[15px]">HEXAGON</span>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-5">
        {nav.map((group) => (
          <div key={group.section}>
            <p className="px-2 mb-1.5 text-[10px] font-semibold tracking-wider text-slate-500">{group.section}</p>
            <ul className="space-y-0.5">
              {group.items.map((item: any) => {
                const active = pathname === item.href || pathname?.startsWith(item.href.split("?")[0] + "/");
                const Icon = item.icon;
                if (item.planned) {
                  return (
                    <li key={item.label}>
                      <div className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-600 cursor-not-allowed">
                        <Icon className="h-4 w-4" />
                        {item.label}
                        <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded bg-hexagon-navyLight text-slate-500">Phase 2</span>
                      </div>
                    </li>
                  );
                }
                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
                        active ? "bg-hexagon-sky/15 text-hexagon-sky" : "text-slate-300 hover:bg-hexagon-navyLight hover:text-white"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-hexagon-border px-4 py-3 flex items-center gap-2 text-xs text-slate-400">
        <span className="h-2 w-2 rounded-full bg-hexagon-land" />
        Agent 16 · Live
      </div>
    </aside>
  );
}

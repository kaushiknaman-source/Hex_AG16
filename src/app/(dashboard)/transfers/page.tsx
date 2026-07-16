"use client";
import { Phase2ListView } from "@/components/phase2/list-view";
export default function TransfersPage() {
  return <Phase2ListView workflowType="transfer" label="Transfers" basePath="/transfers" />;
}

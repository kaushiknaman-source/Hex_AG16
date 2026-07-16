"use client";
import { useParams } from "next/navigation";
import { Phase2CaseDetail } from "@/components/phase2/case-detail";
export default function TransferDetailPage() {
  const params = useParams<{ id: string }>();
  return <Phase2CaseDetail workflowType="transfer" label="Transfer" caseId={params.id} />;
}

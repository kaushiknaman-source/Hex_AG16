"use client";
import { useParams } from "next/navigation";
import { Phase2CaseDetail } from "@/components/phase2/case-detail";
export default function PromotionDetailPage() {
  const params = useParams<{ id: string }>();
  return <Phase2CaseDetail workflowType="promotion" label="Promotion" caseId={params.id} />;
}

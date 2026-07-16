"use client";
import { useParams } from "next/navigation";
import { Phase2CaseDetail } from "@/components/phase2/case-detail";
export default function SalaryReviewDetailPage() {
  const params = useParams<{ id: string }>();
  return <Phase2CaseDetail workflowType="salary_review" label="Salary Review" caseId={params.id} />;
}

import { requireRole, toErrorResponse, ForbiddenError } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";
import { advanceStage } from "@/lib/workflow-engine/engine";
import { isPhase2Type, type Phase2Type } from "@/lib/workflow-engine/phase2-config";
import {
  generateAndStorePromotionLetter,
  generateAndStoreSalaryReviewLetter,
  generateAndStoreTransferLetter,
  generateAndStoreExitLetter,
} from "@/lib/documents/letter-service";

export async function POST(_req: Request, { params }: { params: Promise<{ type: string; id: string }> }) {
  try {
    const { type, id } = await params;
    if (!isPhase2Type(type)) throw new ForbiddenError(`Unknown or unsupported workflow type: ${type}`);
    const workflowType = type as Phase2Type;

    const user = await requireRole(["hr_operations", "admin"]);
    const db = supabaseAdmin();

    const { data: kase } = await db.from("workflow_cases").select("*, employee:employees(*)").eq("id", id).single();
    if (!kase) throw new ForbiddenError("Case not found.");
    if (kase.current_stage !== "letter_generation") {
      throw new ForbiddenError(`Case is not ready for letter generation (stage: ${kase.current_stage}).`);
    }

    const employee = kase.employee;
    if (!employee.email) {
      throw new Error(`${employee.full_name} has no work email on file. Add one via the Employees page before generating this letter.`);
    }

    const metadata = kase.metadata ?? {};
    let letter;

    if (workflowType === "promotion") {
      const action = metadata.manager_review_action;
      if (!action) throw new Error("No manager review data found for this promotion case.");
      letter = await generateAndStorePromotionLetter({
        caseId: id,
        generatedBy: user.id,
        recipientEmail: employee.email,
        employeeName: employee.full_name,
        employeeCode: employee.employee_code,
        currentDesignation: employee.designation,
        newDesignation: action.newDesignation,
        newGrade: action.newGrade,
        effectiveDate: action.effectiveDate,
      });
    } else if (workflowType === "salary_review") {
      const action = metadata.manager_review_action;
      if (!action) throw new Error("No manager review data found for this salary review case.");
      letter = await generateAndStoreSalaryReviewLetter({
        caseId: id,
        generatedBy: user.id,
        recipientEmail: employee.email,
        employeeName: employee.full_name,
        employeeCode: employee.employee_code,
        designation: employee.designation,
        newSalaryAmount: action.newSalaryAmount,
        currency: action.currency ?? "INR",
        effectiveDate: action.effectiveDate,
      });
    } else if (workflowType === "transfer") {
      const action = metadata.hrbp_review_action;
      if (!action) throw new Error("No transfer details found for this case.");
      letter = await generateAndStoreTransferLetter({
        caseId: id,
        generatedBy: user.id,
        recipientEmail: employee.email,
        employeeName: employee.full_name,
        employeeCode: employee.employee_code,
        designation: employee.designation,
        currentDepartment: employee.department,
        newDepartment: action.newDepartment,
        newLocation: action.newLocation,
        effectiveDate: action.effectiveDate,
      });
    } else {
      const action = metadata.hrbp_review_action;
      if (!action) throw new Error("No exit details found for this case.");
      letter = await generateAndStoreExitLetter({
        caseId: id,
        generatedBy: user.id,
        recipientEmail: employee.email,
        employeeName: employee.full_name,
        employeeCode: employee.employee_code,
        designation: employee.designation,
        department: employee.department,
        lastWorkingDay: action.lastWorkingDay,
        exitType: action.exitType,
      });
    }

    const updated = await advanceStage({ caseId: id, actorId: user.id, comments: `${workflowType} letter generated.` });

    return Response.json({ case: updated, letter });
  } catch (err) {
    return toErrorResponse(err);
  }
}

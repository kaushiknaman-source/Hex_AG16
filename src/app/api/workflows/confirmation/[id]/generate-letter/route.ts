import { addMonths } from "date-fns";
import { requireRole, toErrorResponse, ForbiddenError } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";
import { advanceStage } from "@/lib/workflow-engine/engine";
import { generateAndStoreConfirmationLetter, generateAndStoreProbationExtensionLetter } from "@/lib/documents/letter-service";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireRole(["hr_operations", "admin"]);
    const db = supabaseAdmin();

    const { data: kase } = await db.from("workflow_cases").select("*, employee:employees(*)").eq("id", id).single();
    if (!kase) throw new ForbiddenError("Case not found.");
    if (kase.current_stage !== "letter_generation") {
      throw new ForbiddenError(`Case is not ready for letter generation (stage: ${kase.current_stage}).`);
    }

    const { data: managerReview } = await db.from("manager_reviews").select("*").eq("workflow_case_id", id).single();
    if (!managerReview) throw new Error("No manager review found for this case.");

    const employee = kase.employee;
    if (!employee.email) {
      throw new Error(
        `${employee.full_name} has no work email on file. Add one via the Employees page before generating this letter, so it can actually be sent.`
      );
    }
    const recipientEmail = employee.email;

    let letter;
    if (managerReview.recommendation === "confirm") {
      letter = await generateAndStoreConfirmationLetter({
        caseId: id,
        generatedBy: user.id,
        employeeName: employee.full_name,
        employeeCode: employee.employee_code,
        designation: employee.designation,
        confirmationDate: new Date(),
        recipientEmail,
      });
    } else {
      const months = managerReview.extension_months ?? 3;
      const start = new Date();
      const end = addMonths(start, months);
      letter = await generateAndStoreProbationExtensionLetter({
        caseId: id,
        generatedBy: user.id,
        employeeName: employee.full_name,
        employeeCode: employee.employee_code,
        extensionStartDate: start,
        extensionEndDate: end,
        newConfirmationDate: end,
        extensionMonths: months,
        recipientEmail,
      });
    }

    const updated = await advanceStage({
      caseId: id,
      actorId: user.id,
      comments: `Letter generated (${managerReview.recommendation}).`,
    });

    return Response.json({ case: updated, letter });
  } catch (err) {
    return toErrorResponse(err);
  }
}

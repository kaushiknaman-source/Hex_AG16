import { z } from "zod";
import { requireRole, toErrorResponse, ForbiddenError } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";
import { advanceStage } from "@/lib/workflow-engine/engine";
import { sendLetterEmail } from "@/lib/email/resend";
import { draftEmployeeEmail } from "@/lib/ai/claude";
import { isPhase2Type, type Phase2Type } from "@/lib/workflow-engine/phase2-config";

const schema = z.object({
  bodyText: z.string().optional(),
  overrideRecipientEmail: z.string().email().optional(),
});

const subjectByType: Record<Phase2Type, string> = {
  promotion: "Your Promotion Letter — Hexagon Geosystems India",
  salary_review: "Your Compensation Revision Letter — Hexagon Geosystems India",
  transfer: "Your Transfer Letter — Hexagon Geosystems India",
  exit: "Your Relieving Letter — Hexagon Geosystems India",
};

export async function POST(req: Request, { params }: { params: Promise<{ type: string; id: string }> }) {
  try {
    const { type, id } = await params;
    if (!isPhase2Type(type)) throw new ForbiddenError(`Unknown or unsupported workflow type: ${type}`);
    const workflowType = type as Phase2Type;

    const user = await requireRole(["hr_operations", "admin"]);
    const body = schema.parse(await req.json().catch(() => ({})));
    const db = supabaseAdmin();

    const { data: kase } = await db.from("workflow_cases").select("*, employee:employees(*)").eq("id", id).single();
    if (!kase) throw new ForbiddenError("Case not found.");
    if (kase.current_stage !== "email_sent") {
      throw new ForbiddenError(`Case is not ready to send email (stage: ${kase.current_stage}).`);
    }

    const { data: latestLetter } = await db
      .from("generated_letters")
      .select("*")
      .eq("workflow_case_id", id)
      .order("generated_at", { ascending: false })
      .limit(1)
      .single();
    if (!latestLetter) throw new Error("No generated letter found to send.");

    const bodyText =
      body.bodyText ??
      (await draftEmployeeEmail({
        employeeName: kase.employee.full_name,
        letterType: workflowType,
        designation: kase.employee.designation,
        userId: user.id,
        caseId: id,
      }));

    const recipient = body.overrideRecipientEmail ?? latestLetter.recipient_email;

    await sendLetterEmail({
      generatedLetterId: latestLetter.id,
      to: recipient,
      employeeName: kase.employee.full_name,
      subject: subjectByType[workflowType],
      bodyText,
    });

    const updated = await advanceStage({ caseId: id, actorId: user.id, comments: "Letter emailed to employee." });

    // Reflect the outcome on the employee's master record.
    const statusByType: Record<Phase2Type, string> = {
      promotion: "confirmed",
      salary_review: "confirmed",
      transfer: "confirmed",
      exit: "exited",
    };
    await db.from("employees").update({ employment_status: statusByType[workflowType] }).eq("id", kase.employee_id);

    return Response.json({ case: updated, emailBody: bodyText });
  } catch (err) {
    return toErrorResponse(err);
  }
}

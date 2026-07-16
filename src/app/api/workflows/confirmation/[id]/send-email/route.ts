import { z } from "zod";
import { requireRole, toErrorResponse, ForbiddenError } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";
import { advanceStage } from "@/lib/workflow-engine/engine";
import { sendLetterEmail } from "@/lib/email/resend";
import { draftEmployeeEmail } from "@/lib/ai/claude";

const schema = z.object({
  bodyText: z.string().optional(), // if omitted, AI drafts it
  overrideRecipientEmail: z.string().email().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireRole(["hr_operations", "admin"]);
    const body = schema.parse(await req.json().catch(() => ({})));
    const db = supabaseAdmin();

    const { data: kase } = await db.from("workflow_cases").select("*, employee:employees(*)").eq("id", id).single();
    if (!kase) throw new ForbiddenError("Case not found.");
    if (kase.current_stage !== "email_sent") {
      throw new ForbiddenError(`Case is not ready to send email (stage: ${kase.current_stage}).`);
    }

    const { data: managerReview } = await db.from("manager_reviews").select("recommendation").eq("workflow_case_id", id).single();
    const { data: latestLetter } = await db
      .from("generated_letters")
      .select("*")
      .eq("workflow_case_id", id)
      .order("generated_at", { ascending: false })
      .limit(1)
      .single();
    if (!latestLetter) throw new Error("No generated letter found to send.");

    const letterType = managerReview?.recommendation === "extend_probation" ? "probation_extension" : "confirmation";

    const bodyText =
      body.bodyText ??
      (await draftEmployeeEmail({
        employeeName: kase.employee.full_name,
        letterType,
        designation: kase.employee.designation,
        userId: user.id,
        caseId: id,
      }));

    const recipient = body.overrideRecipientEmail ?? latestLetter.recipient_email;

    await sendLetterEmail({
      generatedLetterId: latestLetter.id,
      to: recipient,
      employeeName: kase.employee.full_name,
      subject: letterType === "confirmation" ? "Your Confirmation Letter — Hexagon Geosystems India" : "Your Probation Extension Letter — Hexagon Geosystems India",
      bodyText,
    });

    // Close the workflow and update the employee's master-data status.
    const updated = await advanceStage({ caseId: id, actorId: user.id, comments: "Letter emailed to employee." });
    await db
      .from("employees")
      .update({ employment_status: letterType === "confirmation" ? "confirmed" : "probation" })
      .eq("id", kase.employee_id);

    return Response.json({ case: updated, emailBody: bodyText });
  } catch (err) {
    return toErrorResponse(err);
  }
}

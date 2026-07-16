import { requireRole, toErrorResponse, ForbiddenError } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";

const BUCKET = "letter-templates";

// Accepts a real .docx upload for a Phase 2 letter type (Offer, Appointment,
// Promotion, etc.) and registers it. Confirmation and Probation Extension
// are intentionally excluded — those are built into the generation engine
// from the original uploaded formats and aren't file-based, so re-uploading
// one here wouldn't do anything (there's no reader wired up for it yet).
const NOT_UPLOADABLE = new Set(["confirmation", "probation_extension"]);

export async function POST(req: Request) {
  try {
    const user = await requireRole(["hr_operations", "admin"]);
    const form = await req.formData();

    const file = form.get("file");
    const workflowTypeCode = form.get("workflowTypeCode");
    const name = form.get("name");

    if (!(file instanceof File)) throw new ForbiddenError("No file provided.");
    if (typeof workflowTypeCode !== "string" || !workflowTypeCode) throw new ForbiddenError("Workflow type is required.");
    if (typeof name !== "string" || !name.trim()) throw new ForbiddenError("Template name is required.");
    if (NOT_UPLOADABLE.has(workflowTypeCode)) {
      throw new ForbiddenError(
        "Confirmation and Probation Extension letters are generated from built-in code, not an uploaded file — there's nothing to attach an upload to yet for this type."
      );
    }
    if (!file.name.endsWith(".docx")) throw new ForbiddenError("Only .docx files are supported.");
    if (file.size > 10 * 1024 * 1024) throw new ForbiddenError("File is too large (max 10MB).");

    const db = supabaseAdmin();
    const { data: wfType, error: wfErr } = await db.from("workflow_types").select("id").eq("code", workflowTypeCode).single();
    if (wfErr || !wfType) throw new Error(`Unknown workflow type: ${workflowTypeCode}`);

    const bytes = Buffer.from(await file.arrayBuffer());
    const storagePath = `${workflowTypeCode}/${Date.now()}-${file.name}`;

    const { error: uploadErr } = await db.storage.from(BUCKET).upload(storagePath, bytes, {
      contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      upsert: false,
    });
    if (uploadErr) throw uploadErr;

    const { data: row, error: insertErr } = await db
      .from("letter_templates")
      .insert({
        workflow_type_id: wfType.id,
        name: name.trim(),
        storage_path: storagePath,
        is_active: true,
      })
      .select("*, workflow_type:workflow_types(code, name)")
      .single();
    if (insertErr) throw insertErr;

    return Response.json({ template: row }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

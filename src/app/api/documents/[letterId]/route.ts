import { requireUser, toErrorResponse } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";
import { getSignedLetterUrl } from "@/lib/documents/letter-service";

// Returns short-lived signed URLs for both formats of a generated letter.
// Storage paths are never exposed directly to the client.
export async function GET(_req: Request, { params }: { params: Promise<{ letterId: string }> }) {
  try {
    const { letterId } = await params;
    await requireUser();
    const db = supabaseAdmin();
    const { data: letter, error } = await db.from("generated_letters").select("*").eq("id", letterId).single();
    if (error || !letter) throw new Error("Letter not found.");

    const [pdfUrl, docxUrl] = await Promise.all([
      letter.storage_path_pdf ? getSignedLetterUrl(letter.storage_path_pdf) : null,
      letter.storage_path_docx ? getSignedLetterUrl(letter.storage_path_docx) : null,
    ]);

    return Response.json({ pdfUrl, docxUrl });
  } catch (err) {
    return toErrorResponse(err);
  }
}

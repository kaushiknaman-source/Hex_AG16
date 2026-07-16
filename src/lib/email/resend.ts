import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabase/server";
import { getSignedLetterUrl } from "@/lib/documents/letter-service";

function client() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set.");
  return new Resend(key);
}

export async function sendLetterEmail(params: {
  generatedLetterId: string;
  to: string;
  employeeName: string;
  subject: string;
  bodyText: string;
}) {
  const db = supabaseAdmin();
  const { data: letter, error } = await db.from("generated_letters").select("*").eq("id", params.generatedLetterId).single();
  if (error || !letter) throw new Error("Generated letter not found.");

  const pdfUrl = letter.storage_path_pdf ? await getSignedLetterUrl(letter.storage_path_pdf, 60 * 60 * 24 * 7) : null;

  const html = `
    <div style="font-family: Arial, sans-serif; color:#0A1628; line-height:1.6;">
      <p>${params.bodyText.replace(/\n/g, "<br/>")}</p>
      ${pdfUrl ? `<p><a href="${pdfUrl}" style="color:#00A9E0;">Download your letter (PDF)</a></p>` : ""}
      <p style="color:#6b7280; font-size:12px; margin-top:24px;">Hexagon Geosystems India Pvt Ltd. — HR Operations</p>
    </div>`;

  const result = await client().emails.send({
    from: process.env.RESEND_FROM_EMAIL || "Hexagon HR <hr@hexagon-ag16.example.com>",
    to: params.to,
    subject: params.subject,
    html,
  });

  await db
    .from("generated_letters")
    .update({ email_status: result.error ? "failed" : "sent", sent_at: new Date().toISOString() })
    .eq("id", params.generatedLetterId);

  if (result.error) throw new Error(`Resend error: ${result.error.message}`);
  return result;
}

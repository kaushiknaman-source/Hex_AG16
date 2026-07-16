import { supabaseAdmin } from "@/lib/supabase/server";
import { format } from "date-fns";
import {
  generateConfirmationLetter,
  generateProbationExtensionLetter,
  type ConfirmationLetterData,
  type ProbationExtensionLetterData,
} from "./docx-generator";
import { generateConfirmationLetterPdf, generateProbationExtensionLetterPdf } from "./pdf-generator";

const BUCKET = "generated-letters";

async function upload(pathKey: string, buffer: Buffer, contentType: string) {
  const db = supabaseAdmin();
  const { error } = await db.storage.from(BUCKET).upload(pathKey, buffer, { contentType, upsert: true });
  if (error) throw new Error(`Storage upload failed (${pathKey}): ${error.message}`);
  return pathKey;
}

/** Generate + store both PDF and DOCX for a confirmation case, record the row. */
export async function generateAndStoreConfirmationLetter(params: {
  caseId: string;
  generatedBy: string;
  employeeName: string;
  employeeCode: string;
  designation: string;
  confirmationDate: Date;
  recipientEmail: string;
}) {
  const data: ConfirmationLetterData = {
    employeeName: params.employeeName,
    employeeCode: params.employeeCode,
    designation: params.designation,
    confirmationDate: format(params.confirmationDate, "dd-MM-yyyy"),
    letterDate: format(new Date(), "dd-MM-yyyy"),
  };

  const [docxBuf, pdfBuf] = await Promise.all([generateConfirmationLetter(data), generateConfirmationLetterPdf(data)]);

  const base = `confirmation/${params.caseId}`;
  const [docxPath, pdfPath] = await Promise.all([
    upload(`${base}.docx`, docxBuf, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    upload(`${base}.pdf`, pdfBuf, "application/pdf"),
  ]);

  const db = supabaseAdmin();
  const { data: row, error } = await db
    .from("generated_letters")
    .insert({
      workflow_case_id: params.caseId,
      storage_path_docx: docxPath,
      storage_path_pdf: pdfPath,
      generated_by: params.generatedBy,
      recipient_email: params.recipientEmail,
    })
    .select("*")
    .single();
  if (error) throw error;
  return row;
}

/** Same pipeline for the Probation Extension letter. */
export async function generateAndStoreProbationExtensionLetter(params: {
  caseId: string;
  generatedBy: string;
  employeeName: string;
  employeeCode: string;
  extensionStartDate: Date;
  extensionEndDate: Date;
  newConfirmationDate: Date;
  extensionMonths: number;
  recipientEmail: string;
}) {
  const data: ProbationExtensionLetterData = {
    employeeName: params.employeeName,
    employeeCode: params.employeeCode,
    extensionStartDate: format(params.extensionStartDate, "dd-MM-yyyy"),
    extensionEndDate: format(params.extensionEndDate, "dd-MM-yyyy"),
    newConfirmationDate: format(params.newConfirmationDate, "dd-MM-yyyy"),
    extensionMonths: params.extensionMonths,
    letterDate: format(new Date(), "dd-MM-yyyy"),
  };

  const [docxBuf, pdfBuf] = await Promise.all([
    generateProbationExtensionLetter(data),
    generateProbationExtensionLetterPdf(data),
  ]);

  const base = `probation-extension/${params.caseId}`;
  const [docxPath, pdfPath] = await Promise.all([
    upload(`${base}.docx`, docxBuf, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    upload(`${base}.pdf`, pdfBuf, "application/pdf"),
  ]);

  const db = supabaseAdmin();
  const { data: row, error } = await db
    .from("generated_letters")
    .insert({
      workflow_case_id: params.caseId,
      storage_path_docx: docxPath,
      storage_path_pdf: pdfPath,
      generated_by: params.generatedBy,
      recipient_email: params.recipientEmail,
    })
    .select("*")
    .single();
  if (error) throw error;
  return row;
}

export async function getSignedLetterUrl(storagePath: string, expiresInSeconds = 3600) {
  const { data, error } = await supabaseAdmin().storage.from(BUCKET).createSignedUrl(storagePath, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}

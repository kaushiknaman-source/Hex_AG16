import { supabaseAdmin } from "@/lib/supabase/server";
import { format } from "date-fns";
import {
  generateConfirmationLetter,
  generateProbationExtensionLetter,
  generatePromotionLetter,
  generateSalaryReviewLetter,
  generateTransferLetter,
  generateExitLetter,
  type ConfirmationLetterData,
  type ProbationExtensionLetterData,
  type PromotionLetterData,
  type SalaryReviewLetterData,
  type TransferLetterData,
  type ExitLetterData,
} from "./docx-generator";
import {
  generateConfirmationLetterPdf,
  generateProbationExtensionLetterPdf,
  generatePromotionLetterPdf,
  generateSalaryReviewLetterPdf,
  generateTransferLetterPdf,
  generateExitLetterPdf,
} from "./pdf-generator";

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

async function storeGeneratedLetter(params: {
  caseId: string;
  generatedBy: string;
  recipientEmail: string;
  folder: string;
  docxBuf: Buffer;
  pdfBuf: Buffer;
}) {
  const base = `${params.folder}/${params.caseId}`;
  const [docxPath, pdfPath] = await Promise.all([
    upload(`${base}.docx`, params.docxBuf, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    upload(`${base}.pdf`, params.pdfBuf, "application/pdf"),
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

export async function generateAndStorePromotionLetter(params: { caseId: string; generatedBy: string; recipientEmail: string } & Omit<PromotionLetterData, "letterDate">) {
  const data: PromotionLetterData = { ...params, letterDate: format(new Date(), "dd-MM-yyyy") };
  const [docxBuf, pdfBuf] = await Promise.all([generatePromotionLetter(data), generatePromotionLetterPdf(data)]);
  return storeGeneratedLetter({ caseId: params.caseId, generatedBy: params.generatedBy, recipientEmail: params.recipientEmail, folder: "promotion", docxBuf, pdfBuf });
}

export async function generateAndStoreSalaryReviewLetter(params: { caseId: string; generatedBy: string; recipientEmail: string } & Omit<SalaryReviewLetterData, "letterDate">) {
  const data: SalaryReviewLetterData = { ...params, letterDate: format(new Date(), "dd-MM-yyyy") };
  const [docxBuf, pdfBuf] = await Promise.all([generateSalaryReviewLetter(data), generateSalaryReviewLetterPdf(data)]);
  return storeGeneratedLetter({ caseId: params.caseId, generatedBy: params.generatedBy, recipientEmail: params.recipientEmail, folder: "salary-review", docxBuf, pdfBuf });
}

export async function generateAndStoreTransferLetter(params: { caseId: string; generatedBy: string; recipientEmail: string } & Omit<TransferLetterData, "letterDate">) {
  const data: TransferLetterData = { ...params, letterDate: format(new Date(), "dd-MM-yyyy") };
  const [docxBuf, pdfBuf] = await Promise.all([generateTransferLetter(data), generateTransferLetterPdf(data)]);
  return storeGeneratedLetter({ caseId: params.caseId, generatedBy: params.generatedBy, recipientEmail: params.recipientEmail, folder: "transfer", docxBuf, pdfBuf });
}

export async function generateAndStoreExitLetter(params: { caseId: string; generatedBy: string; recipientEmail: string } & Omit<ExitLetterData, "letterDate">) {
  const data: ExitLetterData = { ...params, letterDate: format(new Date(), "dd-MM-yyyy") };
  const [docxBuf, pdfBuf] = await Promise.all([generateExitLetter(data), generateExitLetterPdf(data)]);
  return storeGeneratedLetter({ caseId: params.caseId, generatedBy: params.generatedBy, recipientEmail: params.recipientEmail, folder: "exit", docxBuf, pdfBuf });
}

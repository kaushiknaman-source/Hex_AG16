import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import fs from "node:fs/promises";
import path from "node:path";
import type {
  ConfirmationLetterData,
  ProbationExtensionLetterData,
  PromotionLetterData,
  SalaryReviewLetterData,
  TransferLetterData,
  ExitLetterData,
} from "./docx-generator";

// Vercel's serverless functions do not ship LibreOffice, so we can't shell
// out to `soffice --convert-to pdf`. Instead both the DOCX and the PDF are
// generated independently from the same structured `data` object, keeping
// wording perfectly in sync between formats.

const PAGE_WIDTH = 612; // US Letter, points
const PAGE_HEIGHT = 792;
const MARGIN = 72;
const BODY_WIDTH = PAGE_WIDTH - MARGIN * 2;

async function buildDoc() {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const italic = await pdf.embedFont(StandardFonts.HelveticaOblique);

  const logoBytes = await fs.readFile(path.join(process.cwd(), "public", "letterhead-logo.png"));
  const logo = await pdf.embedPng(logoBytes);
  const logoDims = logo.scale(0.19);
  page.drawImage(logo, { x: MARGIN, y: PAGE_HEIGHT - MARGIN - logoDims.height, width: logoDims.width, height: logoDims.height });

  let cursorY = PAGE_HEIGHT - MARGIN - logoDims.height - 40;

  function wrapText(text: string, font: typeof regular, size: number, maxWidth: number): string[] {
    const words = text.split(" ");
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const trial = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(trial, size) > maxWidth) {
        if (line) lines.push(line);
        line = w;
      } else {
        line = trial;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function writeParagraph(segments: { text: string; font: typeof regular; size?: number }[], size = 11, gapAfter = 16) {
    // Simple approach: concatenate for wrapping, then re-render segment styling isn't
    // preserved across wraps for mixed bold runs — for our short paragraphs we instead
    // render segment-by-segment on the same line, wrapping only at segment boundaries
    // when needed (letters are short, this stays accurate).
    let x = MARGIN;
    const lineHeight = size + 6;
    for (const seg of segments) {
      const words = seg.text.split(" ");
      for (const w of words) {
        const piece = w + " ";
        const wWidth = seg.font.widthOfTextAtSize(piece, seg.size ?? size);
        if (x + wWidth > MARGIN + BODY_WIDTH) {
          x = MARGIN;
          cursorY -= lineHeight;
        }
        page.drawText(piece, { x, y: cursorY, size: seg.size ?? size, font: seg.font, color: rgb(0.05, 0.08, 0.15) });
        x += wWidth;
      }
    }
    cursorY -= lineHeight + gapAfter;
  }

  function blankLine(h = 14) {
    cursorY -= h;
  }

  return { pdf, page, regular, bold, italic, writeParagraph, blankLine, get y() { return cursorY; } };
}

export async function generateConfirmationLetterPdf(data: ConfirmationLetterData): Promise<Buffer> {
  const { pdf, page, regular, bold, writeParagraph, blankLine } = await buildDoc();

  writeParagraph([{ text: data.letterDate, font: bold }]);
  writeParagraph([{ text: "CONFIRMATION LETTER", font: bold }], 12);
  blankLine(2);
  writeParagraph([{ text: "Name:", font: bold }, { text: ` ${data.employeeName}`, font: regular }]);
  writeParagraph([{ text: "Employee Code:", font: bold }, { text: ` ${data.employeeCode}`, font: regular }]);
  blankLine(6);
  writeParagraph([{ text: `Dear ${data.employeeName},`, font: regular }]);
  blankLine(6);
  writeParagraph([
    { text: "Further to your appointment in the Company, we are pleased to inform you that you have successfully completed your probation period, and your services are being confirmed as", font: regular },
    { text: ` "${data.designation}"`, font: bold },
    { text: " in the company effective", font: regular },
    { text: ` ${data.confirmationDate}.`, font: bold },
  ]);
  writeParagraph([
    {
      text: "All other terms and conditions of your appointment remain unchanged. We look forward to your contributions to the growth of the organization and together we shall be partners in progress.",
      font: regular,
    },
  ]);
  blankLine(6);
  writeParagraph([{ text: "Yours Sincerely,", font: regular }]);
  blankLine(6);
  writeParagraph([{ text: "For Hexagon Geosystems India Pvt Ltd.", font: bold }]);
  blankLine(18);
  writeParagraph([{ text: "Rohit Kaushik", font: bold }]);
  writeParagraph([{ text: "Chief Human Resources Officer - Hexagon India", font: bold }]);

  const bytes = await pdf.save();
  return Buffer.from(bytes);
}

export async function generateProbationExtensionLetterPdf(data: ProbationExtensionLetterData): Promise<Buffer> {
  const { pdf, regular, bold, writeParagraph, blankLine } = await buildDoc();

  writeParagraph([{ text: data.letterDate, font: bold }]);
  writeParagraph([{ text: "PROBATION EXTENSION LETTER", font: bold }], 12);
  blankLine(2);
  writeParagraph([{ text: "Name:", font: bold }, { text: ` ${data.employeeName}`, font: regular }]);
  writeParagraph([{ text: "Employee Code:", font: bold }, { text: ` ${data.employeeCode}`, font: regular }]);
  blankLine(6);
  writeParagraph([{ text: `Dear ${data.employeeName},`, font: regular }]);
  blankLine(6);
  writeParagraph([
    {
      text: "Consequent to the review of your performance during your probation, we would like to inform you that there are a few impactable areas in which your performance has not been up to the levels expected from you. The same has been conveyed to you at the time of your review.",
      font: regular,
    },
  ]);
  writeParagraph([
    { text: `We hereby inform you that your probation has been extended for a period of ${data.extensionMonths} months i.e. from`, font: regular },
    { text: ` ${data.extensionStartDate}`, font: bold },
    { text: " to", font: regular },
    { text: ` ${data.extensionEndDate}.`, font: bold },
    { text: " Your performance will be reviewed during this period and subject to a satisfactory performance you will be confirmed as on", font: regular },
    { text: ` ${data.newConfirmationDate}.`, font: bold },
  ]);
  writeParagraph([
    {
      text: "All the other terms and conditions as detailed in your appointment letter shall remain unchanged. Please sign the duplicate copy of this letter as a token of acceptance of the same.",
      font: regular,
    },
  ]);
  blankLine(6);
  writeParagraph([{ text: "Yours Sincerely,", font: regular }]);
  blankLine(6);
  writeParagraph([{ text: "For Hexagon Geosystems India Pvt Ltd.        I confirm and accept the above", font: bold }]);
  blankLine(18);
  writeParagraph([{ text: "Rohit Kaushik                                    Employee Name", font: bold }]);
  writeParagraph([{ text: "Chief Human Resources Officer - Hexagon India", font: bold }]);

  const bytes = await pdf.save();
  return Buffer.from(bytes);
}

export async function generatePromotionLetterPdf(data: PromotionLetterData): Promise<Buffer> {
  const { pdf, regular, bold, writeParagraph, blankLine } = await buildDoc();
  writeParagraph([{ text: data.letterDate, font: bold }]);
  writeParagraph([{ text: "PROMOTION LETTER", font: bold }], 12);
  blankLine(2);
  writeParagraph([{ text: "Name:", font: bold }, { text: ` ${data.employeeName}`, font: regular }]);
  writeParagraph([{ text: "Employee Code:", font: bold }, { text: ` ${data.employeeCode}`, font: regular }]);
  blankLine(6);
  writeParagraph([{ text: `Dear ${data.employeeName},`, font: regular }]);
  blankLine(6);
  writeParagraph([
    { text: "We are pleased to inform you that in recognition of your contribution and performance, you have been promoted from", font: regular },
    { text: ` ${data.currentDesignation}`, font: bold },
    { text: " to", font: regular },
    { text: ` ${data.newDesignation}${data.newGrade ? ` (Grade: ${data.newGrade})` : ""}`, font: bold },
    { text: ", effective", font: regular },
    { text: ` ${data.effectiveDate}.`, font: bold },
  ]);
  writeParagraph([
    { text: "All other terms and conditions of your employment remain unchanged unless communicated separately. We congratulate you on this achievement and look forward to your continued contribution to the organization.", font: regular },
  ]);
  blankLine(6);
  writeParagraph([{ text: "Yours Sincerely,", font: regular }]);
  blankLine(6);
  writeParagraph([{ text: "For Hexagon Geosystems India Pvt Ltd.", font: bold }]);
  blankLine(18);
  writeParagraph([{ text: "Rohit Kaushik", font: bold }]);
  writeParagraph([{ text: "Chief Human Resources Officer - Hexagon India", font: bold }]);
  return Buffer.from(await pdf.save());
}

export async function generateSalaryReviewLetterPdf(data: SalaryReviewLetterData): Promise<Buffer> {
  const { pdf, regular, bold, writeParagraph, blankLine } = await buildDoc();
  writeParagraph([{ text: data.letterDate, font: bold }]);
  writeParagraph([{ text: "COMPENSATION REVISION LETTER", font: bold }], 12);
  blankLine(2);
  writeParagraph([{ text: "Name:", font: bold }, { text: ` ${data.employeeName}`, font: regular }]);
  writeParagraph([{ text: "Employee Code:", font: bold }, { text: ` ${data.employeeCode}`, font: regular }]);
  blankLine(6);
  writeParagraph([{ text: `Dear ${data.employeeName},`, font: regular }]);
  blankLine(6);
  writeParagraph([
    { text: "Further to your compensation review as", font: regular },
    { text: ` ${data.designation},`, font: bold },
    { text: " we are pleased to inform you that your revised annual compensation will be", font: regular },
    { text: ` ${data.currency} ${data.newSalaryAmount},`, font: bold },
    { text: " effective", font: regular },
    { text: ` ${data.effectiveDate}.`, font: bold },
  ]);
  writeParagraph([
    { text: "All other terms and conditions of your employment remain unchanged. A detailed compensation breakup will be shared separately by the Payroll team.", font: regular },
  ]);
  blankLine(6);
  writeParagraph([{ text: "Yours Sincerely,", font: regular }]);
  blankLine(6);
  writeParagraph([{ text: "For Hexagon Geosystems India Pvt Ltd.", font: bold }]);
  blankLine(18);
  writeParagraph([{ text: "Rohit Kaushik", font: bold }]);
  writeParagraph([{ text: "Chief Human Resources Officer - Hexagon India", font: bold }]);
  return Buffer.from(await pdf.save());
}

export async function generateTransferLetterPdf(data: TransferLetterData): Promise<Buffer> {
  const { pdf, regular, bold, writeParagraph, blankLine } = await buildDoc();
  writeParagraph([{ text: data.letterDate, font: bold }]);
  writeParagraph([{ text: "TRANSFER LETTER", font: bold }], 12);
  blankLine(2);
  writeParagraph([{ text: "Name:", font: bold }, { text: ` ${data.employeeName}`, font: regular }]);
  writeParagraph([{ text: "Employee Code:", font: bold }, { text: ` ${data.employeeCode}`, font: regular }]);
  blankLine(6);
  writeParagraph([{ text: `Dear ${data.employeeName},`, font: regular }]);
  blankLine(6);
  writeParagraph([
    { text: "This is to inform you that you are being transferred from", font: regular },
    { text: ` ${data.currentDepartment}`, font: bold },
    { text: " to", font: regular },
    { text: ` ${data.newDepartment}`, font: bold },
    ...(data.newLocation ? [{ text: " at", font: regular }, { text: ` ${data.newLocation}`, font: bold }] : []),
    { text: ", effective", font: regular },
    { text: ` ${data.effectiveDate}.`, font: bold },
    { text: " Your designation as", font: regular },
    { text: ` ${data.designation}`, font: bold },
    { text: " remains unchanged.", font: regular },
  ]);
  writeParagraph([
    { text: "All other terms and conditions of your employment remain unchanged. Please coordinate with your new reporting manager for onboarding into the new team.", font: regular },
  ]);
  blankLine(6);
  writeParagraph([{ text: "Yours Sincerely,", font: regular }]);
  blankLine(6);
  writeParagraph([{ text: "For Hexagon Geosystems India Pvt Ltd.", font: bold }]);
  blankLine(18);
  writeParagraph([{ text: "Rohit Kaushik", font: bold }]);
  writeParagraph([{ text: "Chief Human Resources Officer - Hexagon India", font: bold }]);
  return Buffer.from(await pdf.save());
}

export async function generateExitLetterPdf(data: ExitLetterData): Promise<Buffer> {
  const { pdf, regular, bold, writeParagraph, blankLine } = await buildDoc();
  writeParagraph([{ text: data.letterDate, font: bold }]);
  writeParagraph([{ text: "RELIEVING LETTER", font: bold }], 12);
  blankLine(2);
  writeParagraph([{ text: "Name:", font: bold }, { text: ` ${data.employeeName}`, font: regular }]);
  writeParagraph([{ text: "Employee Code:", font: bold }, { text: ` ${data.employeeCode}`, font: regular }]);
  blankLine(6);
  writeParagraph([{ text: `Dear ${data.employeeName},`, font: regular }]);
  blankLine(6);
  writeParagraph([
    { text: "This is to confirm that you were employed with Hexagon Geosystems India Pvt Ltd. as", font: regular },
    { text: ` ${data.designation}`, font: bold },
    { text: " in the", font: regular },
    { text: ` ${data.department}`, font: bold },
    { text: " department, and your", font: regular },
    { text: ` ${data.exitType}`, font: bold },
    { text: " is effective from your last working day,", font: regular },
    { text: ` ${data.lastWorkingDay}.`, font: bold },
  ]);
  writeParagraph([
    { text: "We thank you for your contribution during your tenure and wish you success in your future endeavors. Full and final settlement will be processed as per company policy.", font: regular },
  ]);
  blankLine(6);
  writeParagraph([{ text: "Yours Sincerely,", font: regular }]);
  blankLine(6);
  writeParagraph([{ text: "For Hexagon Geosystems India Pvt Ltd.", font: bold }]);
  blankLine(18);
  writeParagraph([{ text: "Rohit Kaushik", font: bold }]);
  writeParagraph([{ text: "Chief Human Resources Officer - Hexagon India", font: bold }]);
  return Buffer.from(await pdf.save());
}

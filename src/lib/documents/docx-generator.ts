import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  UnderlineType,
  Header,
  Footer,
  ImageRun,
} from "docx";
import fs from "node:fs/promises";
import path from "node:path";

// These generators reproduce the exact wording and structure of the
// attached Confirmation_Letter_format.docx and Probation_Extension_Letter.docx.
// Placeholders are replaced with real values before rendering — no template
// engine indirection needed since the letters are short and fixed-format.

export interface ConfirmationLetterData {
  employeeName: string;
  employeeCode: string;
  designation: string;
  confirmationDate: string; // formatted DD-MM-YYYY
  letterDate: string;
}

export interface ProbationExtensionLetterData {
  employeeName: string;
  employeeCode: string;
  extensionStartDate: string;
  extensionEndDate: string;
  newConfirmationDate: string;
  extensionMonths: number;
  letterDate: string;
}

async function letterheadImage(): Promise<Buffer> {
  const p = path.join(process.cwd(), "public", "letterhead-logo.png");
  return fs.readFile(p);
}

function baseHeader(logo: Buffer) {
  return new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.LEFT,
        children: [
          new ImageRun({
            type: "png",
            data: logo,
            transformation: { width: 176, height: 61 },
          }),
        ],
      }),
    ],
  });
}

function baseFooter() {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text: "This letter has been electronically generated.", italics: true, size: 18 }),
        ],
      }),
    ],
  });
}

const PAGE = { width: 12240, height: 15840 }; // US Letter, DXA

export async function generateConfirmationLetter(data: ConfirmationLetterData): Promise<Buffer> {
  const logo = await letterheadImage();

  const doc = new Document({
    sections: [
      {
        properties: { page: { size: PAGE, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
        headers: { default: baseHeader(logo) },
        footers: { default: baseFooter() },
        children: [
          new Paragraph({ children: [new TextRun({ text: data.letterDate, bold: true })] }),
          new Paragraph({ text: "" }),
          new Paragraph({
            children: [new TextRun({ text: "CONFIRMATION LETTER", bold: true, underline: { type: UnderlineType.SINGLE } })],
          }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: "Name: ", bold: true }), new TextRun(data.employeeName)] }),
          new Paragraph({ children: [new TextRun({ text: "Employee Code: ", bold: true }), new TextRun(data.employeeCode)] }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun(`Dear ${data.employeeName},`)] }),
          new Paragraph({ text: "" }),
          new Paragraph({
            children: [
              new TextRun(
                "Further to your appointment in the Company, we are pleased to inform you that you have successfully completed your probation period, and your services are being confirmed as "
              ),
              new TextRun({ text: `"${data.designation}"`, bold: true }),
              new TextRun(" in the company effective "),
              new TextRun({ text: data.confirmationDate, bold: true }),
              new TextRun("."),
            ],
          }),
          new Paragraph({ text: "" }),
          new Paragraph({
            children: [
              new TextRun(
                "All other terms and conditions of your appointment remain unchanged. We look forward to your contributions to the growth of the organization and together we shall be partners in progress."
              ),
            ],
          }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun("Yours Sincerely,")] }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: "For Hexagon Geosystems India Pvt Ltd.", bold: true })] }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: "Rohit Kaushik", bold: true })] }),
          new Paragraph({ children: [new TextRun({ text: "Chief Human Resources Officer - Hexagon India", bold: true })] }),
        ],
      },
    ],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}

export async function generateProbationExtensionLetter(data: ProbationExtensionLetterData): Promise<Buffer> {
  const logo = await letterheadImage();

  const doc = new Document({
    sections: [
      {
        properties: { page: { size: PAGE, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
        headers: { default: baseHeader(logo) },
        footers: { default: baseFooter() },
        children: [
          new Paragraph({ children: [new TextRun({ text: data.letterDate, bold: true })] }),
          new Paragraph({ text: "" }),
          new Paragraph({
            children: [new TextRun({ text: "PROBATION EXTENSION LETTER", bold: true, underline: { type: UnderlineType.SINGLE } })],
          }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun({ text: "Name: ", bold: true }), new TextRun(data.employeeName)] }),
          new Paragraph({ children: [new TextRun({ text: "Employee Code: ", bold: true }), new TextRun(data.employeeCode)] }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun(`Dear ${data.employeeName},`)] }),
          new Paragraph({ text: "" }),
          new Paragraph({
            children: [
              new TextRun(
                "Consequent to the review of your performance during your probation, we would like to inform you that there are a few impactable areas in which your performance has not been up to the levels expected from you. The same has been conveyed to you at the time of your review."
              ),
            ],
          }),
          new Paragraph({ text: "" }),
          new Paragraph({
            children: [
              new TextRun(`We hereby inform you that your probation has been extended for a period of ${data.extensionMonths} months i.e. from `),
              new TextRun({ text: data.extensionStartDate, bold: true }),
              new TextRun(" to "),
              new TextRun({ text: data.extensionEndDate, bold: true }),
              new TextRun(". Your performance will be reviewed during this period and subject to a satisfactory performance you will be confirmed as on "),
              new TextRun({ text: data.newConfirmationDate, bold: true }),
              new TextRun("."),
            ],
          }),
          new Paragraph({ text: "" }),
          new Paragraph({
            children: [
              new TextRun(
                "All the other terms and conditions as detailed in your appointment letter shall remain unchanged. Please sign the duplicate copy of this letter as a token of acceptance of the same."
              ),
            ],
          }),
          new Paragraph({ text: "" }),
          new Paragraph({ children: [new TextRun("Yours Sincerely,")] }),
          new Paragraph({ text: "" }),
          new Paragraph({
            children: [new TextRun({ text: "For Hexagon Geosystems India Pvt Ltd.", bold: true }), new TextRun("        I confirm and accept the above")],
          }),
          new Paragraph({ text: "" }),
          new Paragraph({
            children: [new TextRun({ text: "Rohit Kaushik", bold: true }), new TextRun("                                    "), new TextRun({ text: "Employee Name", bold: true })],
          }),
          new Paragraph({ children: [new TextRun({ text: "Chief Human Resources Officer - Hexagon India", bold: true })] }),
        ],
      },
    ],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}

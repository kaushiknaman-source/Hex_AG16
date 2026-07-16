import Anthropic from "@anthropic-ai/sdk";
import { supabaseAdmin } from "@/lib/supabase/server";

const MODEL = "claude-sonnet-5";

function client() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set.");
  return new Anthropic({ apiKey });
}

async function ask(prompt: string, system: string, maxTokens = 700): Promise<string> {
  const res = await client().messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: prompt }],
  });
  const textBlock = res.content.find((b) => b.type === "text");
  return textBlock && "text" in textBlock ? textBlock.text : "";
}

async function log(params: {
  userId?: string;
  caseId?: string;
  featureType: string;
  prompt: string;
  response: string;
}) {
  await supabaseAdmin().from("ai_interactions").insert({
    user_id: params.userId ?? null,
    workflow_case_id: params.caseId ?? null,
    feature_type: params.featureType,
    prompt: params.prompt,
    response: params.response,
    model: MODEL,
  });
}

/** Summarize a reporting manager's free-text feedback into a crisp performance summary. */
export async function summarizeManagerFeedback(params: {
  rawNotes: string;
  employeeName: string;
  designation: string;
  userId?: string;
  caseId?: string;
}) {
  const system =
    "You are an HR copilot for Hexagon Geosystems India. Summarize manager feedback into a neutral, professional, factual paragraph (max 120 words) suitable for an HR case file. Do not invent facts not present in the notes. Always end by clearly stating whether the tone of the notes supports confirmation or extension, without deciding for the manager.";
  const prompt = `Employee: ${params.employeeName} (${params.designation})\n\nManager's raw notes:\n${params.rawNotes}`;
  const text = await ask(prompt, system, 400);
  await log({ userId: params.userId, caseId: params.caseId, featureType: "summarize", prompt, response: text });
  return text;
}

/** Suggest confirm vs extend-probation based on the manager's notes + rating. */
export async function suggestRecommendation(params: {
  rawNotes: string;
  performanceRating: number;
  employeeName: string;
  userId?: string;
  caseId?: string;
}) {
  const system =
    "You are an HR copilot. Based on a manager's review notes and a 1-5 performance rating, suggest ONE of exactly two outcomes: 'confirm' or 'extend_probation', plus a one-sentence justification. Respond as JSON: {\"recommendation\": \"confirm\"|\"extend_probation\", \"justification\": \"...\"}. This is a suggestion only — HR and the manager retain full authority to override it.";
  const prompt = `Employee: ${params.employeeName}\nRating: ${params.performanceRating}/5\nNotes: ${params.rawNotes}`;
  const text = await ask(prompt, system, 250);
  await log({ userId: params.userId, caseId: params.caseId, featureType: "recommend", prompt, response: text });
  try {
    return JSON.parse(text.replace(/```json|```/g, "").trim());
  } catch {
    return { recommendation: null, justification: text };
  }
}

/** Rewrite any HR comment into clear, professional language. */
export async function rewriteProfessionally(params: { text: string; userId?: string; caseId?: string }) {
  const system =
    "Rewrite the given HR comment in clear, professional, respectful business English. Preserve all facts and the original meaning exactly. Do not add new claims. Return only the rewritten text, nothing else.";
  const result = await ask(params.text, system, 300);
  await log({ userId: params.userId, caseId: params.caseId, featureType: "rewrite", prompt: params.text, response: result });
  return result;
}

/** Draft the notification email that accompanies a generated letter. */
export async function draftEmployeeEmail(params: {
  employeeName: string;
  letterType: "confirmation" | "probation_extension" | "promotion" | "salary_review" | "transfer" | "exit";
  designation?: string;
  userId?: string;
  caseId?: string;
}) {
  const toneByType: Record<string, string> = {
    confirmation: "celebratory but professional",
    probation_extension: "supportive, constructive, non-punitive",
    promotion: "warm and congratulatory",
    salary_review: "professional and positive",
    transfer: "clear and informative, welcoming to the new team/location",
    exit: "respectful, appreciative of their contribution, professional",
  };
  const system = `Draft a short, warm, professional HR email (under 150 words) to an employee, informing them their letter is attached. Match the tone to the letter type: ${toneByType[params.letterType] ?? "professional"}. Return only the email body, no subject line.`;
  const prompt = `Employee: ${params.employeeName}\nLetter type: ${params.letterType}${params.designation ? `\nDesignation: ${params.designation}` : ""}`;
  const text = await ask(prompt, system, 300);
  await log({ userId: params.userId, caseId: params.caseId, featureType: "draft_email", prompt, response: text });
  return text;
}

/** Detect missing/inconsistent information before a case can proceed. */
export async function detectMissingInformation(params: { caseSnapshot: Record<string, unknown>; userId?: string; caseId?: string }) {
  const system =
    "You are validating an HR workflow case before it proceeds. Given the JSON snapshot of the case, list ONLY concrete missing or inconsistent fields (e.g. missing rating, missing recommendation, due date in the past). If everything required is present, respond with exactly: 'No issues found.' Keep it to a short bullet list otherwise.";
  const prompt = JSON.stringify(params.caseSnapshot, null, 2);
  const text = await ask(prompt, system, 300);
  await log({ userId: params.userId, caseId: params.caseId, featureType: "qa", prompt, response: text });
  return text;
}

/** Free-form workflow Q&A assistant (the "AI Assistant" module). */
export async function askWorkflowAssistant(params: { question: string; contextSummary?: string; userId?: string }) {
  const system =
    "You are the HR Copilot for the Hexagon workforce automation platform. Answer questions about HR workflow status, policy, and how to use the platform. Be concise and concrete. If you don't have enough context to answer about a specific case, say so and suggest what to check instead of guessing.";
  const prompt = params.contextSummary ? `Context: ${params.contextSummary}\n\nQuestion: ${params.question}` : params.question;
  const text = await ask(prompt, system, 500);
  await log({ userId: params.userId, featureType: "qa", prompt, response: text });
  return text;
}

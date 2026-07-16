import { z } from "zod";
import { requireUser, toErrorResponse } from "@/lib/auth/rbac";
import { askWorkflowAssistant } from "@/lib/ai/claude";

const schema = z.object({ question: z.string().min(1), contextSummary: z.string().optional() });

// Free-form Q&A used by the "AI Assistant" module in the sidebar.
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = schema.parse(await req.json());
    const answer = await askWorkflowAssistant({ ...body, userId: user.id });
    return Response.json({ answer });
  } catch (err) {
    return toErrorResponse(err);
  }
}

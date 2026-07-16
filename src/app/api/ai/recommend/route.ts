import { z } from "zod";
import { requireRole, toErrorResponse } from "@/lib/auth/rbac";
import { suggestRecommendation } from "@/lib/ai/claude";

const schema = z.object({
  rawNotes: z.string().min(1),
  performanceRating: z.number().int().min(1).max(5),
  employeeName: z.string(),
  caseId: z.string().uuid().optional(),
});

// Used by the Manager Review form's "Suggest recommendation" button.
// The AI's output is advisory only — the manager still picks the final
// recommendation in the form; nothing here writes to the database.
export async function POST(req: Request) {
  try {
    const user = await requireRole(["reporting_manager", "admin"]);
    const body = schema.parse(await req.json());
    const result = await suggestRecommendation({ ...body, userId: user.id });
    return Response.json(result);
  } catch (err) {
    return toErrorResponse(err);
  }
}

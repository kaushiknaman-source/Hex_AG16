import { z } from "zod";
import { requireUser, toErrorResponse } from "@/lib/auth/rbac";
import { rewriteProfessionally } from "@/lib/ai/claude";

const schema = z.object({ text: z.string().min(1) });

// Generic "rewrite professionally" endpoint used by any comment box in the app
// (manager review notes, HRBP comments, audit remarks, etc.)
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const { text } = schema.parse(await req.json());
    const result = await rewriteProfessionally({ text, userId: user.id });
    return Response.json({ result });
  } catch (err) {
    return toErrorResponse(err);
  }
}

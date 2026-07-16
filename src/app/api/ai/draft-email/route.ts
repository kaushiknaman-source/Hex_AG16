import { z } from "zod";
import { requireRole, toErrorResponse } from "@/lib/auth/rbac";
import { draftEmployeeEmail } from "@/lib/ai/claude";

const schema = z.object({
  employeeName: z.string(),
  letterType: z.enum(["confirmation", "probation_extension"]),
  designation: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await requireRole(["hr_operations", "admin"]);
    const body = schema.parse(await req.json());
    const result = await draftEmployeeEmail({ ...body, userId: user.id });
    return Response.json({ result });
  } catch (err) {
    return toErrorResponse(err);
  }
}

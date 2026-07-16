import { z } from "zod";
import { requireRole, requireUser, toErrorResponse } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";

const createEmployeeSchema = z.object({
  employeeCode: z.string().min(1),
  fullName: z.string().min(1),
  email: z.string().email().optional(),
  designation: z.string().min(1),
  department: z.string().min(1),
  divisionFunction: z.string().optional(),
  jobLocation: z.string().optional(),
  gender: z.string().optional(),
  dateOfJoining: z.string(), // ISO date
  probationPeriodMonths: z.number().int().min(1).max(24).default(6),
  reportingManagerId: z.string().uuid().optional(),
  hrbpId: z.string().uuid().optional(),
});

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const db = supabaseAdmin();
    const url = new URL(req.url);
    const search = url.searchParams.get("q");

    let query = db.from("employees").select("*").order("full_name", { ascending: true });

    if (user.role === "reporting_manager") query = query.eq("reporting_manager_id", user.id);
    if (user.role === "hrbp") query = query.eq("hrbp_id", user.id);
    if (search) query = query.or(`full_name.ilike.%${search}%,employee_code.ilike.%${search}%`);

    const { data, error } = await query;
    if (error) throw error;
    return Response.json({ employees: data });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireRole(["hr_operations", "admin"]);
    const body = createEmployeeSchema.parse(await req.json());
    const db = supabaseAdmin();

    const { data, error } = await db
      .from("employees")
      .insert({
        employee_code: body.employeeCode,
        full_name: body.fullName,
        email: body.email ?? null,
        designation: body.designation,
        department: body.department,
        division_function: body.divisionFunction ?? null,
        job_location: body.jobLocation ?? null,
        gender: body.gender ?? null,
        date_of_joining: body.dateOfJoining,
        probation_period_months: body.probationPeriodMonths,
        reporting_manager_id: body.reportingManagerId ?? null,
        hrbp_id: body.hrbpId ?? null,
      })
      .select("*")
      .single();
    if (error) throw error;

    return Response.json({ employee: data }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

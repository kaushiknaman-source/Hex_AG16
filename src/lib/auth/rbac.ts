import { getServerSession } from "next-auth";
import { authOptions } from "./config";
import type { UserRole } from "@/types";

export class UnauthorizedError extends Error {
  status = 401;
}
export class ForbiddenError extends Error {
  status = 403;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department?: string;
}

/** Get the current session's user, or throw 401. Use in every route handler. */
export async function requireUser(): Promise<SessionUser> {
  const session = await getServerSession(authOptions);
  if (!session?.user) throw new UnauthorizedError("Not signed in.");
  return session.user as unknown as SessionUser;
}

/** Throw 403 unless the current user's role is in `allowed`. */
export async function requireRole(allowed: UserRole[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!allowed.includes(user.role)) {
    throw new ForbiddenError(`This action requires one of: ${allowed.join(", ")}.`);
  }
  return user;
}

/** Standard error -> HTTP response mapper for API route catch blocks. */
export function toErrorResponse(err: unknown) {
  const status = (err as any)?.status ?? 500;
  // Supabase/Postgres errors aren't JS Error instances — they're plain
  // objects shaped like { message, code, details, hint }. Without this check,
  // every database-level failure (missing column, constraint violation, RLS
  // denial) surfaced as a useless "Unexpected server error." with no way to
  // debug it. Now the real message comes through either way.
  const message =
    err instanceof Error
      ? err.message
      : typeof (err as any)?.message === "string"
      ? (err as any).message
      : "Unexpected server error.";
  return Response.json({ error: message }, { status });
}

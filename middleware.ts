import { withAuth } from "next-auth/middleware";

// Any route under the (dashboard) group requires a valid NextAuth session.
// API routes enforce their own RBAC in each handler via lib/auth/rbac.ts,
// so they're intentionally excluded here to keep error shapes (JSON, not
// redirects) consistent for fetch() calls from client components.
export default withAuth({
  pages: { signIn: "/login" },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/confirmations/:path*",
    "/promotions/:path*",
    "/salary-reviews/:path*",
    "/transfers/:path*",
    "/exits/:path*",
    "/employees/:path*",
    "/templates/:path*",
    "/generated-letters/:path*",
    "/analytics/:path*",
    "/audit-logs/:path*",
    "/ai-assistant/:path*",
    "/settings/:path*",
  ],
};

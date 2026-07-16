import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase/server";
import type { UserRole } from "@/types";

// Auth strategy: Supabase Auth (email/password, magic-link-capable) issues
// the identity; NextAuth wraps it in a JWT session so every Next.js API
// route and Server Component can read `session.user.role` without an extra
// round trip. Swap CredentialsProvider for an SSO/OAuth provider later
// without touching the rest of the app — role resolution stays the same.
export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const authClient = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        );

        const { data, error } = await authClient.auth.signInWithPassword({
          email: credentials.email,
          password: credentials.password,
        });

        if (error || !data.user) return null;

        const { data: profile } = await supabaseAdmin()
          .from("app_users")
          .select("id, email, full_name, role, department, job_title, avatar_url, is_active")
          .eq("id", data.user.id)
          .single();

        if (!profile || !profile.is_active) return null;

        return {
          id: profile.id,
          email: profile.email,
          name: profile.full_name,
          role: profile.role as UserRole,
          department: profile.department,
          image: profile.avatar_url,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role;
        token.department = (user as any).department;
        token.uid = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.uid as string;
        (session.user as any).role = token.role as UserRole;
        (session.user as any).department = token.department as string;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

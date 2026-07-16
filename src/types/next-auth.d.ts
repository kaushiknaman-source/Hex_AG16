import { UserRole } from "@/types/index";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: UserRole;
      department?: string;
    };
  }
  interface User {
    role: UserRole;
    department?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid: string;
    role: UserRole;
    department?: string;
  }
}

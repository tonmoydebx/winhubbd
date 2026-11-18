import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { useSecureCookies } from "@/lib/security";
import type { Role } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      role: Role;
      image?: string | null;
    };
  }

  interface User {
    role: Role;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    /** Re-check role / isActive from DB periodically. */
    roleCheckedAt?: number;
  }
}

const credentialsSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(8).max(72),
});

/** Session lifetime — short enough to limit stolen-JWT window. */
const SESSION_MAX_AGE = 60 * 60 * 8; // 8 hours
/** How often the JWT is refreshed / role revalidated. */
const SESSION_UPDATE_AGE = 60 * 30; // 30 minutes
const ROLE_RECHECK_MS = 60 * 5 * 1000; // 5 minutes

const secure = useSecureCookies();

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  trustHost: true,
  useSecureCookies: secure,
  session: {
    strategy: "jwt",
    maxAge: SESSION_MAX_AGE,
    updateAge: SESSION_UPDATE_AGE,
  },
  jwt: {
    maxAge: SESSION_MAX_AGE,
  },
  // Cookie flags (httpOnly / Secure / SameSite) come from Auth.js defaults
  // via useSecureCookies — avoid renaming cookies (breaks CSRF/chunking).
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw, request) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;

        const email = parsed.data.email.toLowerCase();
        const ip =
          request?.headers?.get?.("x-forwarded-for")?.split(",")[0]?.trim() ??
          request?.headers?.get?.("x-real-ip") ??
          "unknown";

        // A07: brute-force protection on credential checks.
        const limited = rateLimit(`login:${ip}:${email}`, 8, 15 * 60_000);
        if (!limited.success) return null;

        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user?.passwordHash || !user.isActive) return null;

        const valid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        );
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user.id!;
        token.role = user.role;
        token.roleCheckedAt = Date.now();
        return token;
      }

      if (!token.id) return token;

      const due =
        trigger === "update" ||
        !token.roleCheckedAt ||
        Date.now() - token.roleCheckedAt > ROLE_RECHECK_MS;

      if (due) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.id },
          select: { role: true, isActive: true, email: true, name: true },
        });

        // Revoke JWT if user deleted/disabled (Auth.js drops the cookie).
        if (!dbUser?.isActive) {
          return null;
        }

        token.role = dbUser.role;
        token.email = dbUser.email;
        token.name = dbUser.name;
        token.roleCheckedAt = Date.now();
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id;
        session.user.role = token.role;
        if (token.email) session.user.email = String(token.email);
        if (token.name !== undefined) {
          session.user.name = token.name as string | null;
        }
      }
      return session;
    },
  },
});

export async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("UNAUTHORIZED");
  }
  return session.user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN" && user.role !== "SUPPORT") {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export async function requireStrictAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    throw new Error("FORBIDDEN");
  }
  return user;
}

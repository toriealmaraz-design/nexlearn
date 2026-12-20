import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, UserRole } from "@/lib/schema";
import { verifyPassword } from "@/lib/password";
import { isConfiguredAdminEmail } from "@/lib/admin-policy";

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  providers: [
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
      ? [
          Google({
            clientId: process.env.AUTH_GOOGLE_ID,
            clientSecret: process.env.AUTH_GOOGLE_SECRET,
          }),
        ]
      : []),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email = typeof credentials?.email === "string" ? credentials.email.trim().toLowerCase() : "";
        const password = typeof credentials?.password === "string" ? credentials.password : "";
        if (!email || !password) return null;

        const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
        if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
          return null;
        }

        // Auto-promote admin if email matches allow-list
        if (isConfiguredAdminEmail(email) && !user.isAdmin) {
          await db.update(users).set({ isAdmin: true }).where(eq(users.id, user.id));
        }

        // Determine role: ADMIN if isAdmin is true, otherwise STUDENT
        const userRole = user.isAdmin ? "ADMIN" : "STUDENT";

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          isAdmin: Boolean(user.isAdmin || isConfiguredAdminEmail(email)),
          role: userRole,
        };
      },
    }),
  ],
  session: { strategy: "jwt" },
  cookies: process.env.NODE_ENV === "development"
    ? {
        sessionToken: {
          name: "authjs.session-token",
          options: { httpOnly: true, sameSite: "lax", path: "/", secure: true },
        },
        csrfToken: {
          name: "authjs.csrf-token",
          options: { httpOnly: true, sameSite: "lax", path: "/", secure: true },
        },
        callbackUrl: {
          name: "authjs.callback-url",
          options: { httpOnly: true, sameSite: "lax", path: "/", secure: true },
        },
      }
    : undefined,
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ account, profile, user }) {
      if (account?.provider !== "google") return true;

      const email = user.email?.trim().toLowerCase();
      const googleProfile = profile as { email_verified?: unknown } | undefined;
      if (!email || googleProfile?.email_verified !== true) return false;

      const [existing] = await db
        .select({ id: users.id, name: users.name, image: users.image, isAdmin: users.isAdmin, role: users.role })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      let userId = existing?.id;
      if (existing) {
        await db
          .update(users)
          .set({
            name: user.name ?? existing.name,
            image: user.image ?? existing.image,
            emailVerified: new Date(),
            ...(isConfiguredAdminEmail(email) ? { isAdmin: true, role: "ADMIN" } : { role: "STUDENT" }),
          })
          .where(eq(users.id, existing.id));
      } else {
        const [created] = await db
          .insert(users)
          .values({
            email,
            name: user.name ?? null,
            image: user.image ?? null,
            emailVerified: new Date(),
            isAdmin: isConfiguredAdminEmail(email),
            role: isConfiguredAdminEmail(email) ? "ADMIN" : "STUDENT",
          })
          .onConflictDoNothing({ target: users.email })
          .returning({ id: users.id });

        userId = created?.id;
        if (!userId) {
          const [concurrentUser] = await db
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, email))
            .limit(1);
          userId = concurrentUser?.id;

          if (userId && isConfiguredAdminEmail(email)) {
            await db.update(users).set({ isAdmin: true, role: "ADMIN" }).where(eq(users.id, userId));
          }
        }
      }

      if (!userId) return false;
      user.id = userId;
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) token.sub = user.id;

      if (user) {
        const email = user.email?.trim().toLowerCase();
        if (email) {
          const [account] = await db
            .select({ id: users.id, isAdmin: users.isAdmin, role: users.role })
            .from(users)
            .where(eq(users.email, email))
            .limit(1);

          if (account) {
            token.sub = account.id;
            token.isAdmin = Boolean(account.isAdmin || isConfiguredAdminEmail(email));
            // Output role for use in components
            token.role = account.role;
          }
        } else if (typeof user.isAdmin === "boolean") {
          token.isAdmin = user.isAdmin;
          token.role = user.isAdmin ? "ADMIN" : "STUDENT";
        }
      }

      return token;
    },
    async session({ session, token, user }) {
      if (session.user) {
        session.user.id = token.sub ?? user?.id ?? session.user.id;
        session.user.isAdmin = Boolean(token.isAdmin);
      }
      return session;
    },
  },
});

// Export the role enum for use in components
export type { UserRole };
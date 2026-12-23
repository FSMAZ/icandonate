import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { MAIL_FROM_NOREPLY, MAIL_HELLO } from "@/lib/config";
import { sendAppEmail, welcomeEmailHtml } from "@/lib/email";

const googleConfigured =
  Boolean(process.env.GOOGLE_CLIENT_ID?.replace(/['"]/g, "").trim()) &&
  Boolean(process.env.GOOGLE_CLIENT_SECRET?.replace(/['"]/g, "").trim());

const googleClientId = process.env.GOOGLE_CLIENT_ID?.replace(/['"]/g, "").trim() ?? "";
const googleClientSecret =
  process.env.GOOGLE_CLIENT_SECRET?.replace(/['"]/g, "").trim() ?? "";

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    ...(googleConfigured
      ? [
          GoogleProvider({
            clientId: googleClientId,
            clientSecret: googleClientSecret,
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : []),
    CredentialsProvider({
      id: "credentials",
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email.toLowerCase().trim();
        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            passwordHash: true,
            deletedAt: true,
            emailVerifiedAt: true,
          },
        });

        if (!user?.passwordHash || user.deletedAt) {
          return null;
        }

        if (!user.emailVerifiedAt) {
          return null;
        }

        const valid = await bcrypt.compare(
          credentials.password,
          user.passwordHash
        );

        if (!valid) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
    /** Ops console only - never used by public /login */
    CredentialsProvider({
      id: "admin-credentials",
      name: "Admin",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email.toLowerCase().trim();
        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            passwordHash: true,
            deletedAt: true,
            emailVerifiedAt: true,
            isAdmin: true,
          },
        });

        if (!user?.passwordHash || user.deletedAt || !user.isAdmin) {
          return null;
        }

        if (!user.emailVerifiedAt) {
          return null;
        }

        const valid = await bcrypt.compare(
          credentials.password,
          user.passwordHash,
        );
        if (!valid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "credentials") {
        return true;
      }

      if (account?.provider !== "google") {
        return true;
      }

      const email = user.email?.toLowerCase().trim();
      if (!email) {
        return false;
      }

      const existing = await prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          name: true,
          image: true,
          deletedAt: true,
          emailVerifiedAt: true,
        },
      });
      if (existing?.deletedAt) {
        return false;
      }

      if (!existing) {
        const created = await prisma.user.create({
          data: {
            email,
            name: user.name?.trim() || "Google User",
            phone: "",
            passwordHash: null,
            image: user.image ?? null,
            emailVerifiedAt: new Date(),
          },
          select: { name: true, email: true },
        });
        // Fire-and-forget welcome mail; do not block Google sign-in.
        void sendAppEmail({
          to: created.email,
          from: MAIL_FROM_NOREPLY,
          replyTo: MAIL_HELLO,
          subject: "Welcome to icandonate",
          html: welcomeEmailHtml(created.name),
        }).catch((err) => console.error("Welcome email error:", err));
      } else {
        await prisma.user.update({
          where: { email },
          data: {
            image: user.image ?? existing.image,
            name: existing.name || user.name || existing.name,
            emailVerifiedAt: existing.emailVerifiedAt ?? new Date(),
          },
        });
      }

      return true;
    },
    async jwt({ token, user, account, trigger }) {
      // Only hits DB on sign-in (when `user` is present), not every request.
      // Credentials: id is already our cuid - still need phone for needsPhone.
      // Google: map Google profile email → Prisma User.id.
      if (user?.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email.toLowerCase().trim() },
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            phone: true,
            isAdmin: true,
          },
        });

        if (dbUser) {
          token.id = dbUser.id;
          token.name = dbUser.name;
          token.email = dbUser.email;
          token.picture = dbUser.image ?? token.picture;
          token.needsPhone = !dbUser.phone;
          token.isAdmin = dbUser.isAdmin;
        } else if (
          user.id &&
          (account?.provider === "credentials" ||
            account?.provider === "admin-credentials")
        ) {
          token.id = user.id;
          token.name = user.name;
          token.email = user.email;
          token.isAdmin = account?.provider === "admin-credentials";
        }
      } else if (user?.id) {
        token.id = user.id;
        token.name = user.name;
        token.email = user.email;
      }

      // After complete-profile / settings save, refresh needsPhone flag.
      if (trigger === "update" && token.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: String(token.email).toLowerCase().trim() },
          select: { phone: true, name: true, image: true },
        });
        if (dbUser) {
          token.needsPhone = !dbUser.phone?.trim();
          token.name = dbUser.name;
          if (dbUser.image) token.picture = dbUser.image;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
        if (token.name) session.user.name = token.name as string;
        if (token.email) session.user.email = token.email as string;
        if (token.picture) session.user.image = token.picture as string;
        session.user.needsPhone = Boolean(token.needsPhone);
        session.user.isAdmin = Boolean(token.isAdmin);
      }
      return session;
    },
  },
};

export function isGoogleAuthEnabled() {
  return googleConfigured;
}

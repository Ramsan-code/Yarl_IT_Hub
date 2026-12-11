import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import type { AdminRole } from "@prisma/client";
import { compare } from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authConfig } from "@/auth.config";
import {
  decryptSecret,
  verifyTotp,
} from "@/features/admin/settings/services/totp";
import { audit, consumeLimit } from "@/features/admin/shared/security";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role: AdminRole;
      sessionVersion: number;
    };
  }
}

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(72),
  code: z.string().max(6).optional(),
});

export const oauthProviders = [
  ...(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET
    ? ["github"]
    : []),
  ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
    ? ["google"]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...(oauthProviders.includes("github") ? [GitHub] : []),
    ...(oauthProviders.includes("google") ? [Google] : []),
    Credentials({
      credentials: { email: {}, password: {}, code: {} },
      async authorize(credentials, request) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const { email, password, code } = parsed.data;
        const address =
          request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
          "unknown";
        if (
          !(await consumeLimit("login-ip", address, 60, 15)) ||
          !(await consumeLimit("login-email", email, 10, 15))
        )
          return null;
        const user = await prisma.user.findUnique({ where: { email } });
        if (
          !(await compare(
            password,
            user?.passwordHash ??
              "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYbHjdfMacsueK0XJ6wXDyUeYqgMy32K",
          )) ||
          user?.status !== "ACTIVE"
        )
          return null;
        if (
          user.totpSecret &&
          !verifyTotp(decryptSecret(user.totpSecret), code ?? "")
        )
          return null;
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      if (account?.provider === "credentials") return true;
      if (account?.provider === "google" && profile?.email_verified !== true)
        return false;
      if (account?.provider === "github")
        return Boolean(
          await prisma.account.findUnique({
            where: {
              provider_providerAccountId: {
                provider: "github",
                providerAccountId: account.providerAccountId,
              },
            },
          }),
        );
      return Boolean(
        user.email &&
        (await prisma.user.findFirst({
          where: { email: user.email.toLowerCase(), status: "ACTIVE" },
        })),
      );
    },
    async jwt({ token, user, account }) {
      if (!user) return token;
      const record =
        account?.provider === "github"
          ? (
              await prisma.account.findUnique({
                where: {
                  provider_providerAccountId: {
                    provider: "github",
                    providerAccountId: account.providerAccountId,
                  },
                },
                include: { user: true },
              })
            )?.user
          : await prisma.user.findUnique({
              where: { email: user.email?.toLowerCase() ?? "" },
            });
      if (
        record?.status !== "ACTIVE" ||
        (record.totpSecret && account?.provider !== "credentials")
      )
        return null;
      await audit(prisma, record.id, "LOGIN", "User", record.id);
      return {
        ...token,
        sub: record.id,
        role: record.role,
        sessionVersion: record.sessionVersion,
      };
    },
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.user.role = token.role as AdminRole;
      session.user.sessionVersion = Number(token.sessionVersion);
      return session;
    },
  },
});

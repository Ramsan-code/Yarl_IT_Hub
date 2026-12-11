import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        if (
          parsed.data.email === process.env.ADMIN_EMAIL &&
          parsed.data.password === process.env.ADMIN_PASSWORD
        ) {
          return { id: "admin", name: "Volunteer Coordinator", email: parsed.data.email };
        }
        return null;
      },
    }),
  ],
  pages: { signIn: "/login" },
  callbacks: {
    authorized({ auth: session }) {
      return Boolean(session?.user);
    },
  },
});

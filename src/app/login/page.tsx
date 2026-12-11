import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { oauthProviders, signIn } from "@/auth";
import { HeartHandshake } from "lucide-react";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  async function login(formData: FormData) {
    "use server";
    try {
      await signIn("credentials", {
        email: formData.get("email"),
        password: formData.get("password"),
        code: formData.get("code"),
        redirectTo: "/admin",
      });
    } catch (error) {
      if (error instanceof AuthError) redirect("/login?error=credentials");
      throw error;
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#eef3f0] px-5">
      <div className="w-full max-w-md">
        <form
          action={login}
          className="w-full max-w-md rounded-[28px] border border-white bg-white p-8 shadow-xl"
        >
          <div className="grid size-12 place-items-center rounded-full bg-[#17332d] text-white">
            <HeartHandshake />
          </div>
          <h1 className="mt-6 text-3xl font-semibold">Welcome back</h1>
          <p className="mt-2 text-sm text-[#66766f]">
            Sign in to manage volunteer work.
          </p>
          {error && (
            <p role="alert" className="mt-4 text-red-700">
              Sign-in failed. Check your details and try again.
            </p>
          )}
          <label className="mt-8 grid gap-2 text-sm font-semibold">
            Email
            <input
              name="email"
              type="email"
              required
              className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal"
            />
          </label>
          <label className="mt-5 grid gap-2 text-sm font-semibold">
            Password
            <input
              name="password"
              type="password"
              minLength={8}
              required
              className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal"
            />
          </label>
          <label className="mt-5 grid gap-2 text-sm font-semibold">
            Authenticator code (if enabled)
            <input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal"
            />
          </label>
          <button
            type="submit"
            className="mt-7 w-full rounded-full bg-[#e66c45] px-5 py-3.5 font-semibold text-white"
          >
            Sign in
          </button>
        </form>
        {oauthProviders.map((provider) => (
          <form
            key={provider}
            action={async () => {
              "use server";
              await signIn(provider, { redirectTo: "/admin" });
            }}
          >
            <button className="mt-3 w-full rounded-xl bg-white p-3 capitalize">
              Continue with {provider}
            </button>
          </form>
        ))}
      </div>
    </main>
  );
}

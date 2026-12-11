import { signIn } from "@/auth";
import { HeartHandshake } from "lucide-react";

export default function LoginPage() {
  async function login(formData: FormData) {
    "use server";
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/admin",
    });
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#eef3f0] px-5">
      <form action={login} className="w-full max-w-md rounded-[28px] border border-white bg-white p-8 shadow-xl">
        <div className="grid size-12 place-items-center rounded-full bg-[#17332d] text-white"><HeartHandshake /></div>
        <h1 className="mt-6 text-3xl font-semibold">Welcome back</h1>
        <p className="mt-2 text-sm text-[#66766f]">Sign in to manage volunteer work.</p>
        <label className="mt-8 grid gap-2 text-sm font-semibold">Email<input name="email" type="email" required className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal" /></label>
        <label className="mt-5 grid gap-2 text-sm font-semibold">Password<input name="password" type="password" minLength={8} required className="rounded-xl border border-[var(--line)] px-4 py-3 font-normal" /></label>
        <button type="submit" className="mt-7 w-full rounded-full bg-[#e66c45] px-5 py-3.5 font-semibold text-white">Sign in</button>
      </form>
    </main>
  );
}

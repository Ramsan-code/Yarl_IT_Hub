import { invitationToken } from "@/features/admin/settings/schemas/settings";
import { InviteForm } from "./form";

export const metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function InvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const token = invitationToken.safeParse((await searchParams).token);
  return (
    <main className="grid min-h-screen place-items-center bg-[#eef3f0] p-5">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold">Accept your admin invitation</h1>
        {token.success ? (
          <InviteForm token={token.data} />
        ) : (
          <p className="mt-4">Open a valid invitation link.</p>
        )}
      </section>
    </main>
  );
}

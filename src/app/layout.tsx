import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { publicSettings } from "@/features/admin/settings/services/public-settings";
import { ViewTracker } from "@/components/view-tracker";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { general, seo } = await publicSettings();
  const site = general.title ?? "Yarl Volunteer Works";
  const title = seo.title ?? site;
  const description =
    seo.description ??
    "Stories, photographs, and impact from community volunteering in Yarl.";
  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    ),
    title: { default: title, template: `%s · ${site}` },
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: seo.image ? [seo.image] : undefined,
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <ViewTracker />
      </body>
    </html>
  );
}

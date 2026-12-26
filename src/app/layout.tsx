import type { Metadata } from "next";
import { I18nProvider } from "@/lib/i18n/translations";
import "./globals.css";

export const metadata: Metadata = {
  title: "LINGORA — Learn Languages. Build Your World.",
  description:
    "Commercial-grade CEFR language learning platform with structured curricula, spaced repetition, interactive exercises, and subtle motivational progress tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-brand-bg font-sans text-brand-text antialiased">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}

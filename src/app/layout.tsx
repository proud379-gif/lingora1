import type { Metadata, Viewport } from "next";
import { I18nProvider } from "@/lib/i18n/translations";
import { HeartsProvider } from "@/components/gamification/HeartsProvider";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#4263EB",
};

function resolveSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }
  if (process.env.RENDER_EXTERNAL_URL) {
    return process.env.RENDER_EXTERNAL_URL.replace(/\/+$/, "");
  }
  if (process.env.RAILWAY_PUBLIC_DOMAIN) {
    return `https://${process.env.RAILWAY_PUBLIC_DOMAIN.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "http://localhost:3000";
}

export function generateMetadata(): Metadata {
  const siteUrl = resolveSiteUrl();
  const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: "LINGORA — เกมและแพลตฟอร์มเรียนภาษา 8 ภาษา (Learn Languages. Build Your World.)",
      template: "%s | LINGORA",
    },
    description:
      "เรียนภาษาอังกฤษ ญี่ปุ่น เกาหลี จีน ฝรั่งเศส สเปน เยอรมัน และไทย แบบสนุกสไตล์เกม พร้อมแผนที่โลก World Map, Vocabulary Listening Studio 15,500+ คำ, เสียงอ่านเจ้าของภาษา และแบบฝึกหัดโต้ตอบตามมาตรฐาน CEFR",
    keywords: [
      "LINGORA",
      "เรียนภาษา",
      "เกมเรียนภาษา",
      "เรียนภาษาอังกฤษ",
      "เรียนภาษาญี่ปุ่น",
      "เรียนภาษาเกาหลี",
      "เรียนภาษาจีน",
      "เรียนภาษาฝรั่งเศส",
      "เรียนภาษาสเปน",
      "เรียนภาษาเยอรมัน",
      "ฝึกฟังคำศัพท์",
      "Vocabulary Listening Studio",
      "CEFR language learning",
      "gamified language learning",
    ],
    openGraph: {
      type: "website",
      locale: "th_TH",
      alternateLocale: ["en_US", "ja_JP", "ko_KR", "zh_CN", "fr_FR", "es_ES"],
      url: siteUrl,
      siteName: "LINGORA",
      title: "LINGORA — เกมและแพลตฟอร์มเรียนภาษา 8 ภาษา",
      description:
        "ฝึกฟังคำศัพท์ 15,500+ คำ พร้อมคำอ่านภาษาไทย เกมด่านแผนที่โลก และบทเรียน CEFR ครบ 8 ภาษา",
    },
    twitter: {
      card: "summary_large_image",
      title: "LINGORA — Learn Languages. Build Your World.",
      description:
        "เกมเรียนภาษา 8 ภาษา พร้อมแผนที่โลก World Map และ Vocabulary Listening Studio 15,500+ คำ",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-snippet": -1,
        "max-image-preview": "large",
        "max-video-preview": -1,
      },
    },
    verification: googleVerification ? { google: googleVerification } : undefined,
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteUrl = resolveSiteUrl();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "LINGORA",
    url: siteUrl,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    inLanguage: ["th", "en", "ja", "ko", "zh", "fr", "es", "de"],
    description:
      "Interactive gamified language learning platform covering 8 languages with CEFR curriculum, realistic World Map, and 15,500+ Vocabulary Listening Studio cards.",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "THB",
    },
  };

  return (
    <html lang="th" suppressHydrationWarning>
      <body className="min-h-screen bg-brand-bg font-sans text-brand-text antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <I18nProvider>
          <HeartsProvider>{children}</HeartsProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

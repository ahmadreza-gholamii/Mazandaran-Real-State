import Layout from "@/layout/Layout";
import "./globals.css";
// import Script from "next/script";
import NextAuthProvider from "src/providers/NextAuthProvider";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { FavoritesProvider } from "@/components/module/FavoritesContext";
import { LocalizedDirectionProvider } from "@/components/providers/localized-direction-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import ToastViewport from "@/components/module/ToastViewport";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getServerLanguage } from "@/i18n/serverLanguage";
import { getSiteUrl } from "@/utils/siteUrl";
import { translate } from "@/i18n/translate";

export async function generateMetadata() {
  const language = await getServerLanguage();
  const brandName = translate(language, "brand.name");
  return {
    metadataBase: getSiteUrl(),
    title: {
      default: translate(language, "meta.title"),
      template: `%s | ${brandName}`,
    },
    description: translate(language, "meta.description"),
    applicationName: brandName,
    robots: { index: true, follow: true },
    openGraph: {
      url: getSiteUrl().toString(),
      siteName: brandName,
      locale: language === "fa" ? "fa_IR" : "en_US",
      type: "website",
    },
    twitter: { card: "summary" },
    icons: { icon: "/favicon.ico" },
  };
}

export default async function RootLayout({ children }) {
  const language = await getServerLanguage();
  return (
    <html
      lang={language}
      dir={language === "fa" ? "rtl" : "ltr"}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-background text-foreground">
        {/* <Script
          id="theme-init"
          src="/theme-init.js"
          strategy="beforeInteractive"
        /> */}
        <ThemeProvider>
          <LanguageProvider initialLanguage={language}>
            <LocalizedDirectionProvider>
              <TooltipProvider>
                <NextAuthProvider>
                  <FavoritesProvider>
                    <Layout>{children}</Layout>
                    <ToastViewport />
                  </FavoritesProvider>
                </NextAuthProvider>
              </TooltipProvider>
            </LocalizedDirectionProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

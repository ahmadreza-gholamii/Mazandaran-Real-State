import Footer from "./Footer";
import Header from "./Header";
import { getServerLanguage } from "@/i18n/serverLanguage";

export default async function Layout({ children }) {
  const language = await getServerLanguage();
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 pb-24 pt-6 sm:px-6 sm:pt-8 md:pb-0 lg:px-8">
        {children}
      </main>
      <Footer language={language} />
    </div>
  );
}

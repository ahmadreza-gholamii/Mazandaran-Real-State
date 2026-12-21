import ResetPasswordPage from "@/components/template/ResetPasswordPage";

export const metadata = {
  title: "Reset password | بازنشانی گذرواژه",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function ResetPassword({ searchParams }) {
  const params = await searchParams;
  const token = typeof params?.token === "string" ? params.token : "";
  return <ResetPasswordPage token={token} />;
}

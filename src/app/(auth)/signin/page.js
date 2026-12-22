import SignInPage from "@/components/template/SignInPage";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Sign in | ورود",
  robots: { index: false, follow: false },
};

async function Signin() {
  const session = await getServerSession(authOptions);

  if (session) redirect("/");
  return (
    <div>
      <SignInPage />
    </div>
  );
}

export default Signin;

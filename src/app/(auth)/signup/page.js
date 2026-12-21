import SignUpPage from "@/components/template/SignUpPage";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

async function SignUp() {
  const session = await getServerSession(authOptions);

  if (session) redirect("/");
  return (
    <div>
      <SignUpPage />
    </div>
  );
}

export default SignUp;

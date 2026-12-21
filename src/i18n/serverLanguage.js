import { cookies } from "next/headers";

export async function getServerLanguage() {
  const cookieStore = await cookies();
  return cookieStore.get("language")?.value === "en" ? "en" : "fa";
}

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { TOKEN_COOKIE_NAME, verifyToken } from "@/lib/auth";

export default async function Home() {
  const token = (await cookies()).get(TOKEN_COOKIE_NAME)?.value;

  if (token) {
    try {
      verifyToken(token);
      redirect("/dashboard");
    } catch {
      redirect("/login");
    }
  }

  redirect("/login");
}

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import DashboardClient from "./DashboardClient";
import { TOKEN_COOKIE_NAME, verifyToken } from "@/lib/auth";

export default async function DashboardPage() {
  const token = (await cookies()).get(TOKEN_COOKIE_NAME)?.value;

  if (!token) {
    redirect("/login");
  }

  let user;

  try {
    user = verifyToken(token);
  } catch {
    redirect("/login");
  }

  return (
    <DashboardClient
      user={{
        username: user.username,
        email: user.email,
      }}
    />
  );
}

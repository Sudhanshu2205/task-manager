import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AuthForm from "./AuthForm";
import { TOKEN_COOKIE_NAME, verifyToken } from "@/lib/auth";

export default async function LoginPage() {
  const token = (await cookies()).get(TOKEN_COOKIE_NAME)?.value;

  if (token) {
    try {
      verifyToken(token);
      redirect("/dashboard");
    } catch {
      // Invalid token falls through to login form.
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(251,191,36,0.28),_transparent_30%),linear-gradient(135deg,_#f8fafc,_#fff7ed_55%,_#e0f2fe)] px-6 py-10">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-6xl items-center justify-center">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="hidden rounded-[2rem] bg-slate-950 p-10 text-white shadow-[0_24px_80px_rgba(15,23,42,0.24)] lg:block">
            <p className="text-sm uppercase tracking-[0.3em] text-amber-300">
              Technical Assessment
            </p>
            <h2 className="mt-4 max-w-xl text-5xl font-semibold leading-tight">
              Build, secure, deploy, and explain every layer.
            </h2>
            <div className="mt-8 grid gap-4 text-sm text-slate-300">
              <p>JWT auth is stored in HTTP-only cookies.</p>
              <p>Task descriptions are encrypted before they reach MongoDB.</p>
              <p>
                Dashboard APIs support pagination, status filters, and title
                search.
              </p>
            </div>
          </section>
          <AuthForm />
        </div>
      </div>
    </main>
  );
}

"use client";

import { FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

const initialForm = {
  username: "",
  email: "",
  password: "",
};

export default function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const response = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: mode,
        ...form,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      setError(
        data?.error?.details?.join(" ") ||
          data?.error?.message ||
          "Request failed."
      );
      return;
    }

    setSuccess(data.message);
    setForm(initialForm);

    startTransition(() => {
      router.push("/dashboard");
      router.refresh();
    });
  };

  return (
    <section className="w-full max-w-md rounded-[2rem] border border-black/10 bg-white/85 p-8 shadow-[0_24px_80px_rgba(15,23,42,0.14)] backdrop-blur">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-amber-700">
          Task Manager
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-900">
          {mode === "login" ? "Welcome back" : "Create your workspace"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Secure JWT authentication, HTTP-only cookies, and encrypted task
          descriptions are ready to demo.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        {mode === "register" && (
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">
              Username
            </span>
            <input
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-slate-400"
              value={form.username}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  username: event.target.value,
                }))
              }
              placeholder="Avi"
              required
            />
          </label>
        )}

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">
            Email
          </span>
          <input
            type="email"
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-slate-400"
            value={form.email}
            onChange={(event) =>
              setForm((current) => ({ ...current, email: event.target.value }))
            }
            placeholder="you@example.com"
            required
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-700">
            Password
          </span>
          <input
            type="password"
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-slate-400"
            value={form.password}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                password: event.target.value,
              }))
            }
            placeholder="Minimum 8 characters"
            required
          />
        </label>

        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        {success ? <p className="text-sm text-emerald-700">{success}</p> : null}

        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {isPending
            ? "Please wait..."
            : mode === "login"
              ? "Sign in"
              : "Create account"}
        </button>
      </form>

      <button
        type="button"
        className="mt-6 text-sm font-medium text-slate-700 underline decoration-slate-300 underline-offset-4"
        onClick={() => {
          setMode((current) => (current === "login" ? "register" : "login"));
          setError("");
          setSuccess("");
        }}
      >
        {mode === "login"
          ? "Need an account? Register"
          : "Already have an account? Login"}
      </button>
    </section>
  );
}

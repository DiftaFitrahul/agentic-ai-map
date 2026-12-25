"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/shared/auth/client";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const signingUp = mode === "signUp";

  async function submit(form: FormData) {
    setPending(true);
    setError(undefined);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    const result = signingUp
      ? await authClient.signUp.email({ email, password, name: email.split("@")[0] ?? email })
      : await authClient.signIn.email({ email, password });
    if (result.error) {
      setError(result.error.message ?? "Could not sign you in");
      setPending(false);
      return;
    }
    router.replace("/"); // replace, not push: Back must not return to the login form
    router.refresh(); // drop anything rendered while signed out
  }
  return (
    <form
      className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-3 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit(new FormData(event.currentTarget));
      }}
    >
      <h1 className="text-2xl font-semibold">{signingUp ? "Create account" : "Sign in"}</h1>
      <label className="grid gap-1">
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="rounded-lg border px-3 py-2"
        />
      </label>
      <label className="grid gap-1">
        Password
        <input
          name="password"
          type="password"
          required
          minLength={10}
          autoComplete={signingUp ? "new-password" : "current-password"}
          className="rounded-lg border px-3 py-2"
        />
      </label>
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      <button disabled={pending} className="rounded-lg border px-4 py-2 disabled:opacity-40">
        {signingUp ? "Create account" : "Sign in"}
      </button>
      <button
        type="button"
        className="underline"
        onClick={() => setMode(signingUp ? "signIn" : "signUp")}
      >
        {signingUp ? "I already have an account" : "I need an account"}
      </button>
    </form>
  );
}

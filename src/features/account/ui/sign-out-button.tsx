"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/shared/auth/client";

export function SignOutButton() {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "pending" | "failed">("idle");

  async function signOut() {
    setState("pending");
    const { error } = await authClient.signOut();
    if (error) return setState("failed");
    router.replace("/login");
    router.refresh(); // drop pages that were rendered for this user
  }

  return (
    <button
      type="button"
      className="mt-3 w-full rounded-lg border px-3 py-2 disabled:opacity-40"
      disabled={state === "pending"}
      onClick={() => void signOut()}
    >
      {state === "failed" ? "Could not sign out. Try again" : "Sign out"}
    </button>
  );
}

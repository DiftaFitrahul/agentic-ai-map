"use client";

import { useState } from "react";
import { authClient } from "@/shared/auth/client";

export function SignOutButton() {
  const [state, setState] = useState<"idle" | "pending" | "failed">("idle");

  async function signOut() {
    setState("pending");
    const { error } = await authClient.signOut();
    if (error) return setState("failed");
    // A full page load, not router.replace: Next keeps visited pages with their state
    // (this button's "pending", the login form's inputs), so the next user would get them.
    // Signed out, the reloaded page redirects to /login.
    window.location.reload();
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

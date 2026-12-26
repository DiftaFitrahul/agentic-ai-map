import { Suspense } from "react";
import { createChatAction } from "@/features/chat/server";
import { requireUser } from "@/shared/auth/server";

export default function Page() {
  return (
    <Suspense>
      <Welcome />
    </Suspense>
  );
}
async function Welcome() {
  const user = await requireUser();
  return (
    <form action={createChatAction} className="grid h-full place-content-center gap-4 text-center">
      <h1 className="text-2xl font-semibold">Hi {user.name}, what should we build?</h1>
      <button className="rounded-lg border px-4 py-2">Start a chat</button>
    </form>
  );
}

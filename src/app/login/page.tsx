import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/features/account";
import { getUser } from "@/shared/auth/server";

export default function Page() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}

async function Login() {
  if (await getUser()) redirect("/");
  return <AuthForm />;
}

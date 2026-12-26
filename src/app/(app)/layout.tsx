import { Suspense } from "react";
import { createChatAction, listChats } from "@/features/chat/server";
import { requireUser } from "@/shared/auth/server";
import { SignOutButton } from "@/features/account";
import { ChatListItem } from "@/features/chat";
import Link from "next/link";
import { Sidebar } from "@/shared/ui/sidebar";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid h-dvh grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[16rem_minmax(0,1fr)] md:grid-rows-1">
      <Sidebar label="Chats">
        <form action={createChatAction}>
          <button className="mb-3 w-full rounded-lg border px-3 py-2">New chat</button>
        </form>
        <Link href="/pages" className="mb-3 block rounded px-2 py-1">
          <span aria-hidden="true">📄</span> My pages
        </Link>
        <Suspense fallback={<p className="text-neutral-500">Loading…</p>}>
          <ChatList />
        </Suspense>
        <SignOutButton />
      </Sidebar>
      <main className="min-w-0 overflow-y-auto">{children}</main>
    </div>
  );
}
async function ChatList() {
  const user = await requireUser();
  const chats = await listChats(user.id);
  return (
    <ul className="space-y-1">
      {chats.map((chat) => (
        <ChatListItem key={chat.id} chat={chat} />
      ))}
    </ul>
  );
}

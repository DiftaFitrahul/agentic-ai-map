import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChatView } from "@/features/chat";
import { loadHistory } from "@/features/chat/server";
import { loadMap } from "@/features/maps/server";
import { listFiles } from "@/features/files/server";
import { requireUser } from "@/shared/auth/server";

export default function Page({ params }: PageProps<"/c/[chatId]">) {
  return (
    <Suspense fallback={<p className="p-4 text-neutral-500">Loading chat…</p>}>
      {params.then(({ chatId }) => (
        <Chat key={chatId} chatId={chatId} />
      ))}
    </Suspense>
  );
}

async function Chat({ chatId }: { chatId: string }) {
  const user = await requireUser();
  const map = await loadMap(user.id, chatId); // undefined when the chat is not theirs
  if (!map) notFound();
  return (
    <ChatView
      chatId={chatId}
      initialMessages={await loadHistory(user.id, chatId)}
      initialMap={map}
      initialFiles={await listFiles(user.id, chatId)}
    />
  );
}

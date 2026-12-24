"use client";

import { usePathname } from "next/navigation";
import { deleteChatAction } from "../../server/chat.action";

export function DeleteChatButton({ chatId }: { chatId: string }) {
  const isOpen = usePathname() === `/c/${chatId}`;

  return (
    <form action={deleteChatAction}>
      <input type="hidden" name="chatId" value={chatId} />
      <input type="hidden" name="isOpen" value={String(isOpen)} />
      <button
        type="submit"
        className="w-full rounded px-3 py-1.5 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
      >
        Delete
      </button>
    </form>
  );
}

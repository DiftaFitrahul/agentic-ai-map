import Link from "next/link";
import { deleteChatAction } from "../server/chat.action";
import { DeleteChatButton } from "./component/delete-chat-button";

// Native popover: opens on click, closes on outside click or Esc, no client JS.
export function ChatListItem({ chat }: { chat: { id: string; title: string } }) {
  const menuId = `chat-menu-${chat.id}`;
  const anchor = `--chat-${chat.id}`;

  return (
    <li className="group flex items-center rounded hover:bg-neutral-100 has-[:popover-open]:bg-neutral-100 dark:hover:bg-neutral-800 dark:has-[:popover-open]:bg-neutral-800">
      <Link href={`/c/${chat.id}`} className="min-w-0 flex-1 truncate px-2 py-1">
        {chat.title}
      </Link>
      <button
        type="button"
        popoverTarget={menuId}
        aria-label={`Options for ${chat.title}`}
        style={{ anchorName: anchor }}
        className="rounded px-2 py-1 leading-none opacity-0 group-hover:opacity-100 group-has-[:popover-open]:opacity-100 hover:bg-neutral-200 focus-visible:opacity-100 dark:hover:bg-neutral-700"
      >
        ⋯
      </button>
      <div
        id={menuId}
        popover="auto"
        style={{ positionAnchor: anchor, positionArea: "bottom span-left" }}
        className="inset-auto m-0 mt-1 w-36 rounded-lg border bg-background p-1 shadow-lg"
      >
        <DeleteChatButton chatId={chat.id} />
      </div>
    </li>
  );
}

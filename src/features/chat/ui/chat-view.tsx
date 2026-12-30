"use client";

import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  isToolUIPart,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type UIMessage,
} from "ai";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { MapPanel } from "@/features/maps";
import { FileTray, type FileInfo } from "@/features/files";
import type { MapSpec } from "@/shared/map/map.schema";
import { toPhase } from "../chat.logic";
import { messageTextSchema, type ChatRequest } from "../chat.schema";
import { mapUpdatesIn } from "../map-updates";
import { ToolPart } from "./tool-part";
import { useStickToBottom } from "./use-stick-to-bottom";

/** Sends only what is new. The server never trusts history from the browser. */
function toRequest(chatId: string, messages: UIMessage[]): ChatRequest {
  const last = messages.at(-1);
  const messageId = last?.id ?? "";
  const answered = last?.parts
    .filter(isToolUIPart)
    .findLast((p) => p.state === "approval-responded");

  if (last?.role === "assistant" && answered?.state === "approval-responded") {
    const { id: approvalId, approved } = answered.approval;
    return { kind: "approval", chatId, messageId, approvalId, approved };
  }
  const text = last?.parts.map((p) => (p.type === "text" ? p.text : "")).join("") ?? "";
  return { kind: "message", chatId, messageId, text };
}

const transport = new DefaultChatTransport({
  api: "/api/chat",
  prepareSendMessagesRequest: ({ id, messages }) => ({ body: toRequest(id, messages) }),
});

type Props = {
  chatId: string;
  initialMessages: UIMessage[];
  initialFiles: FileInfo[];
  initialMap: { map: MapSpec; version: number; latest: number };
};

export function ChatView(props: Props) {
  const router = useRouter();
  const { messages, sendMessage, addToolApprovalResponse, status, error, stop, regenerate } =
    useChat({
      id: props.chatId,
      messages: props.initialMessages,
      transport,
      sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
      onFinish: () => router.refresh(), // the sidebar title may have changed
    });
  const { ref: logRef, onScroll } = useStickToBottom(messages);
  const phase = toPhase(status, error);
  const busy = phase.kind === "thinking" || phase.kind === "streaming";

  // Searching all messages is work, so only do it again when the messages change.
  const updates = useMemo(() => mapUpdatesIn(messages), [messages]);
  const hasMap = props.initialMap.latest > 0 || updates.length > 0;

  return (
    // On a phone the map is above the chat. From `md` on, it takes the space on the right.
    <div className="flex h-dvh flex-col-reverse md:flex-row">
      <section
        className={`flex min-h-0 w-full flex-1 flex-col p-4 ${hasMap ? "md:max-w-md" : "mx-auto max-w-2xl"}`}
      >
        <div
          ref={logRef}
          onScroll={onScroll}
          role="log"
          aria-label="Messages"
          className="flex-1 space-y-4 overflow-y-auto"
        >
          {messages.map((message) => (
            <Message
              key={message.id}
              message={message}
              busy={busy}
              onApproval={(id, approved) => void addToolApprovalResponse({ id, approved })}
            />
          ))}
          {phase.kind === "thinking" && <p className="text-neutral-500">Thinking…</p>}
          {phase.kind === "failed" && (
            <p role="alert" className="text-red-600">
              {phase.message}{" "}
              <button className="underline" onClick={() => regenerate()}>
                Try again
              </button>
            </p>
          )}
        </div>
        <FileTray chatId={props.chatId} initial={props.initialFiles} />
        <Composer busy={busy} onSend={(text) => sendMessage({ text })} onStop={stop} />
      </section>
      {hasMap && (
        <div className="h-1/2 border-b md:h-full md:flex-1 md:border-b-0 md:border-l">
          <MapPanel
            chatId={props.chatId}
            initial={props.initialMap}
            updates={updates}
            busy={busy}
          />
        </div>
      )}
    </div>
  );
}

function Message(props: {
  message: UIMessage;
  busy: boolean;
  onApproval(approvalId: string, approved: boolean): void;
}) {
  const mine = props.message.role === "user";
  return (
    <article
      aria-label={mine ? "You" : "Assistant"}
      className={
        mine
          ? "ml-auto w-fit max-w-[80%] rounded-xl bg-neutral-200 px-3 py-2 dark:bg-neutral-800"
          : "space-y-3"
      }
    >
      {props.message.parts.map((part, i) => {
        if (part.type === "text") {
          return (
            <p key={i} className="whitespace-pre-wrap">
              {part.text}
            </p>
          );
        }
        if (!isToolUIPart(part)) return null;
        return <ToolPart key={i} part={part} busy={props.busy} onApproval={props.onApproval} />;
      })}
    </article>
  );
}

function Composer(props: { busy: boolean; onSend(text: string): void; onStop(): void }) {
  const [draft, setDraft] = useState("");
  const valid = messageTextSchema.safeParse(draft).success;

  return (
    <form
      className="flex gap-2 pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (props.busy || !valid) return;
        props.onSend(draft.trim());
        setDraft("");
      }}
    >
      <input
        aria-label="Message"
        className="flex-1 rounded-lg border px-3 py-2"
        placeholder="Describe the map or page you want…"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      {props.busy ? (
        <button type="button" className="rounded-lg border px-4" onClick={props.onStop}>
          Stop
        </button>
      ) : (
        <button className="rounded-lg border px-4 disabled:opacity-40" disabled={!valid}>
          Send
        </button>
      )}
    </form>
  );
}

"use client";

import { useChat } from "@ai-sdk/react";
import { useRouter } from "next/navigation";
import {
  DefaultChatTransport,
  isToolUIPart,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type UIMessage,
} from "ai";
import { useState } from "react";
import { toPhase } from "../chat.logic";
import { messageTextSchema, type ChatRequest } from "../chat.schema";
import { ToolPart } from "./tool-part";
import { useStickToBottom } from "./use-stick-to-bottom";

/** Send only what is new. The server never trusts history from the browser. */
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

export function ChatView(props: { chatId: string; initialMessages: UIMessage[] }) {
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

  return (
    <section className="mx-auto flex h-full w-full max-w-2xl flex-col p-4">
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
      <Composer busy={busy} onSend={(text) => sendMessage({ text })} onStop={stop} />
    </section>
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
        placeholder="Describe the site you want…"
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

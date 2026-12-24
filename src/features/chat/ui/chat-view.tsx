"use client";

import { useChat } from "@ai-sdk/react";
import { useRouter } from "next/navigation";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useState } from "react";
import { toPhase } from "../chat.logic";
import { messageTextSchema, type ChatRequest } from "../chat.schema";
import { useStickToBottom } from "./use-stick-to-bottom";

const transport = new DefaultChatTransport({
  api: "/api/chat",
  // Send only what is new. The server never trusts history from the browser.
  prepareSendMessagesRequest({ id, messages }) {
    const last = messages.at(-1);
    const text = last?.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
    const body: ChatRequest = { chatId: id, messageId: last?.id ?? "", text: text ?? "" };
    return { body };
  },
});

export function ChatView(props: { chatId: string; initialMessages: UIMessage[] }) {
  const router = useRouter();
  const { messages, sendMessage, status, error, stop, regenerate } = useChat({
    id: props.chatId,
    messages: props.initialMessages,
    transport,
    onFinish: () => router.refresh(),
  });
  const { ref: logRef, onScroll } = useStickToBottom(messages);
  const phase = toPhase(status, error);
  const busy = phase.kind === "thinking" || phase.kind === "streaming";

  return (
    <section className="mx-auto flex h-dvh w-full max-w-2xl flex-col p-4">
      <div
        ref={logRef}
        onScroll={onScroll}
        role="log"
        aria-label="Messages"
        className="flex-1 space-y-4 overflow-y-auto"
      >
        {messages.map((message) => (
          <Message key={message.id} message={message} />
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

function Message({ message }: { message: UIMessage }) {
  const mine = message.role === "user";
  return (
    <article
      aria-label={mine ? "You" : "Assistant"}
      className={
        mine
          ? "ml-auto w-fit max-w-[80%] rounded-xl bg-neutral-200 px-3 py-2 dark:bg-neutral-800"
          : ""
      }
    >
      {message.parts.map((part, i) =>
        part.type === "text" ? (
          <p key={i} className="whitespace-pre-wrap">
            {part.text}
          </p>
        ) : null,
      )}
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

import type { UIMessage } from "ai";
import { expect, it } from "vitest";
import { mapUpdatesIn } from "./map-updates";

const call = (output: unknown, title = "Hi") => ({
  type: "tool-updateMap",
  toolCallId: crypto.randomUUID(),
  state: "output-available",
  input: { steps: [{ kind: "heading", heading: { title } }] },
  output,
});
const message = (...parts: unknown[]) =>
  ({ id: crypto.randomUUID(), role: "assistant", parts }) as UIMessage;

it("finds changes that worked, in order of version", () => {
  const messages = [
    message({ type: "text", text: "Sure" }, call({ ok: true, version: 2 }, "Two")),
    message(call({ ok: false, problems: ["no"] }), call({ ok: true, version: 1 }, "One")),
  ];
  expect(mapUpdatesIn(messages).map((u) => u.version)).toEqual([1, 2]);
});

it("ignores a call that is still running", () => {
  const running = { ...call(undefined), state: "input-available", output: undefined };
  expect(mapUpdatesIn([message(running)])).toEqual([]);
});

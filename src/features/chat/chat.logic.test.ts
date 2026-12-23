import {describe, expect, it} from "vitest";
import { deriveTitle, toPhase} from "./chat.logic";

describe("deriveTitle", ()=>{
   it("collapses whitespace", () => {
    expect(deriveTitle("  build   me\na site ")).toBe("build me a site");
  });
  it("falls back when there is no text", () => {
    expect(deriveTitle("   ")).toBe("New chat");
  });
  it("cuts long text at a word and adds an ellipsis", () => {
    const title = deriveTitle("make a landing page for my coffee shop in Yogyakarta");
    expect(title).toBe("make a landing page for my coffee shop…");
    expect(title.length).toBeLessThanOrEqual(41);
  });
   it("cuts one very long word", () => {
    expect(deriveTitle("a".repeat(100))).toBe(`${"a".repeat(40)}…`);
  });
});

describe("toPhase", ()=>{
   it("maps every status", () => {
    expect(toPhase("ready", undefined)).toEqual({ kind: "idle" });
    expect(toPhase("submitted", undefined)).toEqual({ kind: "thinking" });
    expect(toPhase("streaming", undefined)).toEqual({ kind: "streaming" });
  });
  it("carries a message only when it failed", () => {
    expect(toPhase("error", new Error("boom"))).toEqual({ kind: "failed", message: "boom" });
  });
  it("unwraps a JSON error from our API", () => {
    expect(toPhase("error", new Error('{"error":"Chat not found"}'))).toEqual({
      kind: "failed",
      message: "Chat not found",
    });
  });
  it("still has a message when the error is missing", () => {
    expect(toPhase("error", undefined)).toEqual({
      kind: "failed",
      message: "Something went wrong",
    });
  });
});
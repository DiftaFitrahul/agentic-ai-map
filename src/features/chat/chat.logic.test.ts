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
});
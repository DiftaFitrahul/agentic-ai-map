import { describe, expect, it } from "vitest";
import { shouldFollow } from "./use-stick-to-bottom";

// A 1000 px list in a 200 px window: scrollTop 800 is the very bottom.
const box = (scrollTop: number, scrollHeight = 1000) => ({
  scrollTop,
  scrollHeight,
  clientHeight: 200,
});

describe("shouldFollow", () => {
  it("stops following on a small scroll up near the bottom", () => {
    expect(shouldFollow(800, box(780), true)).toBe(false);
  });
  it("stops following on a big scroll up", () => {
    expect(shouldFollow(800, box(700), true)).toBe(false);
  });
  it("follows again when back within 40 px of the bottom", () => {
    expect(shouldFollow(700, box(770), false)).toBe(true);
  });
  it("stays stopped when scrolling down but still far from the bottom", () => {
    expect(shouldFollow(500, box(600), false)).toBe(false);
  });
  it("keeps following when content shrinks and the browser pulls scrollTop back", () => {
    expect(shouldFollow(800, box(600, 800), true)).toBe(true);
  });
});

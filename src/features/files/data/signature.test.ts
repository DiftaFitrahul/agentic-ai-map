import { expect, it } from "vitest";
import { hasRightSignature } from "./signature";

const bytes = (text: string) => Uint8Array.from(text, (letter) => letter.charCodeAt(0));

it.each([
  ["png", "\x89PNG\r\n\x1a\n…"],
  ["jpeg", "\xFF\xD8\xFF\xE0…"],
  ["webp", "RIFF\x10\x00\x00\x00WEBPVP8 "],
  ["pdf", "%PDF-1.7\n…"],
] as const)("knows a real %s", (kind, start) => {
  expect(hasRightSignature(kind, bytes(start))).toBe(true);
  expect(hasRightSignature(kind, bytes("<script>alert(1)</script>"))).toBe(false);
  expect(hasRightSignature(kind, new Uint8Array())).toBe(false);
});

it("does not take another RIFF file for a WebP", () => {
  expect(hasRightSignature("webp", bytes("RIFF\x10\x00\x00\x00WAVEfmt "))).toBe(false);
});

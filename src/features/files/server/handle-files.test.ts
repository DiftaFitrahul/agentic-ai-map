import { beforeEach, expect, it, vi } from "vitest";
import { createTestChat, createTestUser } from "@/shared/testing/db";
import { fileInfoSchema, uploadTicketSchema } from "../files.schema";
import { finishUpload, openFile, serveData, serveOriginal, startUpload } from "./handle-files";

const signedIn = vi.hoisted(() => ({ user: null as { id: string } | null }));
vi.mock("@/shared/auth/server", () => ({ getUser: async () => signedIn.user }));

const CSV = "name,lat,lng,cups\nKopi Tugu,-7.7829,110.3671,80\nKopi Kraton,-7.8053,110.3642,120\n";

let chatId: string;
beforeEach(async () => {
  signedIn.user = await createTestUser();
  chatId = await createTestChat(signedIn.user.id);
});

const start = (name: string, bytes: number, chat = chatId) =>
  startUpload(
    new Request("http://test/api/files", {
      method: "POST",
      body: JSON.stringify({ chatId: chat, name, bytes }),
    }),
  );

const ticketFor = async (name: string, bytes: number) =>
  uploadTicketSchema.parse(await (await start(name, bytes)).json());

/** Does what the browser does. The storage server is a real one. */
async function upload(name: string, body: string | Buffer<ArrayBuffer>) {
  const { fileId, url, contentType } = await ticketFor(name, Buffer.byteLength(body));
  const sent = await fetch(url, {
    method: "PUT",
    body,
    headers: { "content-type": contentType },
  });
  expect(sent.status).toBe(200);
  return fileInfoSchema.parse(await (await finishUpload(fileId)).json());
}

it("stores a CSV, describes it and serves it as GeoJSON", async () => {
  const file = await upload("shops.csv", CSV);
  expect(file).toMatchObject({ status: "ready", profile: { features: 2, shapes: ["Point"] } });

  const data = await (await serveData(file.id)).json();
  expect(data.features[0].geometry.coordinates).toEqual([110.3671, -7.7829]);
});

it("explains a file that it cannot use", async () => {
  const file = await upload("people.csv", "name,city\nBudi,Sleman\n");
  expect(file).toMatchObject({ status: "failed", profile: null });
  expect(file.problem).toContain("Name two columns");
  expect((await serveData(file.id)).status).toBe(404);
});

it("notices positions in metres", async () => {
  const file = await upload("utm.csv", "x,y\n430000,9138000\n");
  expect(file.problem).toContain("not in degrees");
});

it("keeps an image as it is, and lets a browser show it safely", async () => {
  const png = "\x89PNG…";
  const file = await upload("Menü 1.png", Buffer.from(png, "latin1"));
  expect(file).toMatchObject({ status: "ready", kind: "png", profile: null });

  const { headers } = await serveOriginal(file.id);
  expect(headers.get("content-type")).toBe("image/png");
  expect(headers.get("content-disposition")).toBe("inline; filename*=UTF-8''Men%C3%BC%201.png");
  expect(headers.get("content-security-policy")).toContain("sandbox");
  expect(headers.get("x-content-type-options")).toBe("nosniff");
  expect((await serveData(file.id)).status).toBe(404); // it is not map data
});

it("hands a PDF over as a download, never as a page", async () => {
  const file = await upload("menu.pdf", "%PDF-1.7\n…");
  const { headers } = await serveOriginal(file.id);
  expect(headers.get("content-type")).toBe("application/pdf");
  expect(headers.get("content-disposition")).toMatch(/^attachment;/);
});

it("opens for the agent only an image or PDF of this chat and this user", async () => {
  const userId = signedIn.user!.id;
  const png = await upload("menu.png", Buffer.from("\x89PNG…", "latin1"));
  const csv = await upload("shops.csv", CSV);
  const fake = await upload("photo.png", "<script>alert(1)</script>");

  expect(await openFile(userId, chatId, png.id)).toMatchObject({ contentType: "image/png" });
  expect(await openFile(userId, chatId, csv.id)).toBeUndefined(); // map data goes to the map
  expect(await openFile(userId, chatId, fake.id)).toBeUndefined(); // failed
  expect(await openFile(userId, await createTestChat(userId), png.id)).toBeUndefined();
  expect(await openFile((await createTestUser()).id, chatId, png.id)).toBeUndefined();
});

it("notices a web page that is dressed up as a photo", async () => {
  const file = await upload("photo.png", "<script>alert(1)</script>");
  expect(file).toMatchObject({ status: "failed", problem: "This is not a real PNG file." });
  expect((await serveOriginal(file.id)).status).toBe(404);
});

it("refuses other types, big files and other people's chats", async () => {
  expect((await start("virus.exe", 10)).status).toBe(415);
  expect((await start("drawing.svg", 10)).status).toBe(415);
  expect((await start("big.csv", 11 * 1024 * 1024)).status).toBe(413);
  const theirs = await createTestChat((await createTestUser()).id);
  expect((await start("shops.csv", 10, theirs)).status).toBe(404);
});

it("storage refuses more bytes than promised", async () => {
  const { url, contentType } = await ticketFor("small.csv", 5);
  const headers = { "content-type": contentType };
  expect((await fetch(url, { method: "PUT", body: "far too long", headers })).status).toBe(403);
});

it("does not believe 'done' when nothing arrived", async () => {
  const { fileId } = await ticketFor("shops.csv", 100);
  const file = await (await finishUpload(fileId)).json();
  expect(file).toMatchObject({ status: "failed" });
});

it("hides a file from everybody else", async () => {
  const file = await upload("shops.csv", CSV);
  signedIn.user = await createTestUser();
  expect((await serveData(file.id)).status).toBe(404);
  expect((await serveOriginal(file.id)).status).toBe(404);
  expect((await finishUpload(file.id)).status).toBe(404);
});

it("refuses strangers and requests it cannot read", async () => {
  const file = await upload("shops.csv", CSV);
  const nonsense = new Request("http://test/api/files", { method: "POST", body: "{" });
  expect((await startUpload(nonsense)).status).toBe(400);

  signedIn.user = null;
  expect((await start("shops.csv", 10)).status).toBe(401);
  expect((await finishUpload(file.id)).status).toBe(401);
  expect((await serveData(file.id)).status).toBe(404);
});

it("gives the same answer when 'done' arrives twice", async () => {
  const file = await upload("shops.csv", CSV);
  expect(await (await finishUpload(file.id)).json()).toEqual(file);
});

it("keeps to 20 files per chat, even in parallel", async () => {
  const answers = await Promise.all(Array.from({ length: 25 }, () => start("a.csv", 5)));
  expect(answers.filter((r) => r.ok)).toHaveLength(20);
});

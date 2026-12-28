import { connection } from "next/server";
import { servePlayer } from "@/features/maps/server";

export async function GET() {
  await connection(); // the policy holds our address, so build it on the server that runs
  return servePlayer();
}

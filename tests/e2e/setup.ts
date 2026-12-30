import { setupStorage } from "../../scripts/setup-storage.mjs";

/** Runs once before the browser tests. */
export default async function setup() {
  await setupStorage(process.env.S3_BUCKET!, process.env.APP_URL!);
}

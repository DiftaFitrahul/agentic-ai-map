import "server-only";
import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@/shared/env";

const Bucket = env.S3_BUCKET;
const s3 = new S3Client({
  endpoint: env.S3_ENDPOINT,
  region: env.S3_REGION,
  forcePathStyle: true, // http://host/bucket/key, which every S3 copy understands
  requestChecksumCalculation: "WHEN_REQUIRED", // the newer default breaks signed uploads elsewhere
  credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY },
});

/** A link that allows exactly one thing: this file, this type, this size, for five minutes. */
export function signUpload(Key: string, file: { contentType: string; bytes: number }) {
  const command = new PutObjectCommand({
    Bucket,
    Key,
    ContentType: file.contentType,
    ContentLength: file.bytes,
  });
  return getSignedUrl(s3, command, {
    expiresIn: 300,
    signableHeaders: new Set(["host", "content-type", "content-length"]),
  });
}

/** The size of a stored file, or undefined when it never arrived. */
export async function storedSize(Key: string): Promise<number | undefined> {
  try {
    return (await s3.send(new HeadObjectCommand({ Bucket, Key }))).ContentLength;
  } catch (error) {
    if (error instanceof Error && error.name === "NotFound") return undefined;
    throw error;
  }
}

export async function readStored(Key: string): Promise<Uint8Array> {
  const { Body } = await s3.send(new GetObjectCommand({ Bucket, Key }));
  if (!Body) throw new Error("Storage sent an empty answer");
  return Body.transformToByteArray();
}

/** Passes the fie on piece by piece, so a big one never fills our memory. */
export async function streamStored(Key: string): Promise<ReadableStream> {
  const { Body } = await s3.send(new GetObjectCommand({ Bucket, Key }));
  if (!Body) throw new Error("Storage sent an empty answer");
  return Body.transformToWebStream();
}

export async function store(Key: string, Body: string | Uint8Array, ContentType: string) {
  await s3.send(new PutObjectCommand({ Bucket, Key, Body, ContentType }));
}

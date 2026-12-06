import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const PUBLIC_CARDS_DIR = path.resolve(process.cwd(), "public/cards");
const CONCURRENCY = 8;

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

async function main() {
  const bucketName = requiredEnv("NEON_STORAGE_BUCKET");
  const client = new S3Client({
    region: requiredEnv("NEON_STORAGE_REGION"),
    endpoint: requiredEnv("NEON_STORAGE_ENDPOINT"),
    forcePathStyle: true,
    credentials: {
      accessKeyId: requiredEnv("NEON_STORAGE_ACCESS_KEY_ID"),
      secretAccessKey: requiredEnv("NEON_STORAGE_SECRET_ACCESS_KEY"),
    },
  });

  try {
    const files = (await fs.readdir(PUBLIC_CARDS_DIR))
      .filter((file) => file.toLowerCase().endsWith(".webp"))
      .sort();
    if (files.length === 0) {
      throw new Error(`No WebP card images found in ${PUBLIC_CARDS_DIR}`);
    }

    let nextIndex = 0;
    let uploaded = 0;
    const workers = Array.from({ length: CONCURRENCY }, async () => {
      while (nextIndex < files.length) {
        const file = files[nextIndex++];
        const body = await fs.readFile(path.join(PUBLIC_CARDS_DIR, file));
        await client.send(
          new PutObjectCommand({
            Bucket: bucketName,
            Key: file,
            Body: body,
            ContentLength: body.length,
            ContentType: "image/webp",
            CacheControl: "public, max-age=86400",
          })
        );
        uploaded++;
        if (uploaded % 100 === 0 || uploaded === files.length) {
          console.log(`Uploaded ${uploaded}/${files.length} card images`);
        }
      }
    });

    await Promise.all(workers);
    console.log(`Uploaded ${uploaded} images to Neon bucket ${bucketName}`);
  } finally {
    client.destroy();
  }
}

main().catch((error: unknown) => {
  console.error("Neon image upload failed:", error);
  process.exitCode = 1;
});

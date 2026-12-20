import { NextRequest, NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_BYTES = 2 * 1024 * 1024;

function getR2Client() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  const publicUrl = process.env.R2_PUBLIC_URL;

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) {
    return null;
  }

  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });

  return { client, bucket, publicUrl: publicUrl.replace(/\/+$/, "") };
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session?.userId) {
      return NextResponse.json({ error: "Connectez-vous pour televerser une photo." }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "Aucun fichier image recu." }, { status: 400 });
    }

    const mime = file.type || "image/jpeg";
    if (!ALLOWED_TYPES.has(mime)) {
      return NextResponse.json({ error: "Formats acceptes : JPG, PNG ou WebP." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "Image trop volumineuse (max 2 Mo)." }, { status: 400 });
    }

    const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
    const key = `community/${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;

    const r2 = getR2Client();
    if (r2) {
      await r2.client.send(
        new PutObjectCommand({
          Bucket: r2.bucket,
          Key: key,
          Body: buffer,
          ContentType: mime,
          CacheControl: "public, max-age=31536000, immutable",
        })
      );
      return NextResponse.json({ ok: true, imageUrl: `${r2.publicUrl}/${key}`, storage: "r2" });
    }

    try {
      const uploadDir = path.join(process.cwd(), "public", "uploads", "community");
      await mkdir(uploadDir, { recursive: true });
      const filename = path.basename(key);
      await writeFile(path.join(uploadDir, filename), buffer);
      return NextResponse.json({ ok: true, imageUrl: `/uploads/community/${filename}`, storage: "local" });
    } catch {
      return NextResponse.json({
        ok: true,
        imageUrl: `data:${mime};base64,${buffer.toString("base64")}`,
        storage: "inline",
      });
    }
  } catch (err) {
    console.error("Upload community error:", err);
    return NextResponse.json({ error: "Erreur lors du televersement de la photo." }, { status: 500 });
  }
}
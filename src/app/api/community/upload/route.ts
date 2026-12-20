import { NextRequest, NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_BYTES = 2 * 1024 * 1024; // 2 Mo apres compression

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

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (buffer.byteLength === 0 || buffer.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "Image trop volumineuse (max 2 Mo)." }, { status: 400 });
    }

    const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;

    try {
      const uploadDir = path.join(process.cwd(), "public", "uploads", "community");
      await mkdir(uploadDir, { recursive: true });
      await writeFile(path.join(uploadDir, filename), buffer);
      return NextResponse.json({ ok: true, imageUrl: `/uploads/community/${filename}` });
    } catch {
      const dataUrl = `data:${mime};base64,${buffer.toString("base64")}`;
      return NextResponse.json({ ok: true, imageUrl: dataUrl });
    }
  } catch (err) {
    console.error("Upload community error:", err);
    return NextResponse.json({ error: "Erreur lors du televersement de la photo." }, { status: 500 });
  }
}
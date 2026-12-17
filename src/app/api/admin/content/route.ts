import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSecret } from "@/lib/auth";

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 7)
  );
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization") || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const body = await req.json();
    const providedSecret = String(body.adminSecret || bearerToken || "").trim();

    if (!providedSecret || providedSecret !== getAdminSecret()) {
      return NextResponse.json({ error: "Accès admin refusé." }, { status: 401 });
    }

    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const category = String(body.category || "FORMATION").trim();
    const videoUrl = String(body.videoUrl || "").trim();
    const thumbnailUrl = String(body.thumbnailUrl || "").trim();
    const patternTitle = String(body.patternTitle || "").trim();
    const patternPdfUrl = String(body.patternPdfUrl || "").trim();
    const suppliesRaw = Array.isArray(body.supplies) ? body.supplies : [];

    if (!title || !description || !videoUrl || !thumbnailUrl) {
      return NextResponse.json(
        { error: "Titre, description, URL vidéo et URL miniature sont requis." },
        { status: 400 }
      );
    }

    const suppliesToCreate = suppliesRaw
      .map((s: { name?: string; quantity?: string; shopifyUrl?: string }) => ({
        name: String(s.name || "").trim(),
        quantity: String(s.quantity || "").trim(),
        shopifyUrl: String(s.shopifyUrl || "").trim(),
      }))
      .filter((s: { name: string; quantity: string; shopifyUrl: string }) => s.name && s.quantity);

    const createdVideo = await prisma.video.create({
      data: {
        title,
        slug: slugify(title),
        description,
        category,
        videoUrl,
        thumbnailUrl,
        isFeatured: Boolean(body.isFeatured),
        supplies:
          suppliesToCreate.length > 0
            ? {
                create: suppliesToCreate.map(
                  (s: { name: string; quantity: string; shopifyUrl: string }) => ({
                    name: s.name,
                    quantity: s.quantity,
                    shopifyUrl: s.shopifyUrl || null,
                  })
                ),
              }
            : undefined,
      },
    });

    if (patternTitle && patternPdfUrl) {
      await prisma.pattern.create({
        data: {
          title: patternTitle,
          pdfUrl: patternPdfUrl,
          fileUrl: patternPdfUrl,
          sizes: String(body.sizes || "34-46").trim() || "34-46",
          format: String(body.format || "PDF A4 & A0").trim() || "PDF A4 & A0",
          video: {
            connect: { id: createdVideo.id },
          },
        },
      });
    }

    const video = await prisma.video.findUnique({
      where: { id: createdVideo.id },
      include: {
        patterns: true,
        supplies: true,
      },
    });

    return NextResponse.json({ video: video || createdVideo }, { status: 201 });
  } catch (err) {
    console.error("Admin create content error:", err);
    return NextResponse.json(
      { error: "Erreur lors de l'enregistrement en base de données." },
      { status: 500 }
    );
  }
}
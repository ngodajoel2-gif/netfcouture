import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSecret } from "@/lib/auth";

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
    const level = String(body.level || "Tous niveaux").trim();
    const duration = String(body.duration || "30 min").trim();
    const videoUrl = String(body.videoUrl || "").trim();
    const thumbnail = String(body.thumbnail || body.thumbnailUrl || "").trim();
    const patternTitle = String(body.patternTitle || "").trim();
    const patternPdfUrl = String(body.patternPdfUrl || "").trim();
    const suppliesRaw = Array.isArray(body.supplies) ? body.supplies : [];

    if (!title || !description || !videoUrl || !thumbnail) {
      return NextResponse.json(
        { error: "Titre, description, URL vidéo et URL miniature sont requis." },
        { status: 400 }
      );
    }

    const suppliesToCreate = suppliesRaw
      .map((s: { item?: string; name?: string; quantity?: string; shopifyUrl?: string }) => ({
        label: String(s.item || s.name || "").trim(),
        quantity: String(s.quantity || "").trim(),
        shopifyUrl: String(s.shopifyUrl || "").trim(),
      }))
      .filter((s: { label: string; quantity: string; shopifyUrl: string }) => s.label && s.quantity);

    const createdVideo = await prisma.video.create({
      data: {
        title,
        description,
        category,
        level,
        duration,
        videoUrl,
        thumbnail,
        isFeatured: Boolean(body.isFeatured),
        supplies:
          suppliesToCreate.length > 0
            ? {
                create: suppliesToCreate.map(
                  (s: { label: string; quantity: string; shopifyUrl: string }) => ({
                    item: s.label,
                    name: s.label,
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
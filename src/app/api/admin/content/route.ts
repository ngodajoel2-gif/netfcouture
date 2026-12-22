import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSecret, getSessionFromCookies } from "@/lib/auth";



function normalizeCategory(raw?: unknown): string {
  const v = String(raw || "").trim();
  const lower = v.toLowerCase();
  if (lower === "formation" || lower === "formations") return "Formation";
  if (lower === "emission" || lower === "emissions" || lower === "émission" || lower === "émissions") return "Emission";
  if (lower === "concours") return "Concours";
  return v || "Formation";
}

async function isAdminAuthorized(req: NextRequest): Promise<boolean> {
  const secret = req.headers.get("x-admin-secret");
  if (secret && secret === getAdminSecret()) return true;
  const session = await getSessionFromCookies();
  if (!session?.userId) return false;
  const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { role: true } });
  return user?.role === "ADMIN";
}

export async function GET(req: NextRequest) {
  if (!(await isAdminAuthorized(req))) {
    return NextResponse.json({ error: "Acces refuse" }, { status: 403 });
  }

  const db = prisma as any;
  const [series, videos] = await Promise.all([
    db.series.findMany({ include: { _count: { select: { videos: true } } }, orderBy: { createdAt: "desc" } }),
    db.video.findMany({ include: { series: true, supplies: true }, orderBy: { createdAt: "desc" } }),
  ]);

  return NextResponse.json({ series, videos });
}

function normalizeSuppliesInput(raw: unknown): Array<{ item: string; quantity: string }> {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw.split(/\r?\n/)
      : [];

  return list
    .map((entry: any) => {
      if (typeof entry === "string") {
        const line = entry.trim();
        if (!line) return null;
        const parenMatch = line.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
        if (parenMatch) {
          return { item: parenMatch[1].trim() || line, quantity: parenMatch[2].trim() };
        }
        const colonIdx = line.indexOf(":");
        if (colonIdx > 0 && colonIdx < line.length - 1) {
          return {
            item: line.slice(0, colonIdx).trim(),
            quantity: line.slice(colonIdx + 1).trim(),
          };
        }
        return { item: line, quantity: "" };
      }
      if (entry && typeof entry === "object") {
        const item = String(entry.item || entry.name || entry.title || entry.label || "").trim();
        if (!item) return null;
        const quantity = entry.quantity !== undefined && entry.quantity !== null
          ? String(entry.quantity).trim()
          : "";
        return { item, quantity };
      }
      return null;
    })
    .filter(Boolean) as Array<{ item: string; quantity: string }>;
}
async function saveVideoSuppliesSafe(dbClient: any, videoId: string, rawSupplies: unknown) {
  if (rawSupplies === undefined || !dbClient?.supply) return { warning: null as string | null };
  const list = normalizeSuppliesInput(rawSupplies);
  try {
    if (typeof dbClient.supply.deleteMany === "function") {
      await dbClient.supply.deleteMany({ where: { videoId } });
    }
    if (list.length > 0 && typeof dbClient.supply.createMany === "function") {
      await dbClient.supply.createMany({
        data: list.map((sup: any) => ({
          videoId,
          item: String(sup.item || sup.name || "").trim(),
          quantity: String(sup.quantity ?? ""),
        })),
      });
    }
    return { warning: null as string | null };
  } catch (err: any) {
    console.error("saveVideoSuppliesSafe error:", err);
    return { warning: err?.message || "Erreur enregistrement fournitures" };
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await isAdminAuthorized(req))) {
      return NextResponse.json({ error: "Acces refuse (compte ADMIN requis)" }, { status: 403 });
    }

    const body = await req.json();
    const db = prisma as any;

    if (body.type === "series") {
      const title = String(body.title || "").trim();
      if (!title) return NextResponse.json({ error: "Titre de serie requis." }, { status: 400 });

      const series = await db.series.create({
        data: {
          title,
          description: body.description ? String(body.description) : "",
          category: normalizeCategory(body.category),
          coverImage: body.coverImage ? String(body.coverImage) : null,
          introVideo: body.introVideo ? String(body.introVideo) : null,
          isFeatured: Boolean(body.isFeatured),
        },
      });
      return NextResponse.json({ ok: true, series });
    }

    const title = String(body.title || "").trim();
    const videoUrl = String(body.videoUrl || "").trim();
    if (!title || !videoUrl) {
      return NextResponse.json({ error: "Titre et URL/UID video requis." }, { status: 400 });
    }

    const video = await db.video.create({
      data: {
        title,
        description: body.description ? String(body.description) : "",
        category: normalizeCategory(body.category),
        thumbnail: body.thumbnailUrl ? String(body.thumbnailUrl).trim() : "/uploads/default-thumb.jpg",
        thumbnailUrl: body.thumbnailUrl ? String(body.thumbnailUrl) : null,
        videoUrl,
        level: body.level ? String(body.level).trim() : "Debutant",
        introVideoUrl: body.introVideoUrl ? String(body.introVideoUrl) : null,
        patternPdfUrl: body.patternPdfUrl ? String(body.patternPdfUrl) : null,
        duration: body.duration ? String(body.duration) : "01:28",
        durationSec: Math.max(0, Number(body.durationSec || 0)),
        isStandalone: body.seriesId ? false : true,
        seriesId: body.seriesId ? String(body.seriesId) : null,
        episodeNumber: body.episodeNumber ? Number(body.episodeNumber) : null,
      },
    });

    const supRes = await saveVideoSuppliesSafe(db, video.id, body.supplies);
    const videoWithSupplies = await db.video.findUnique({
      where: { id: video.id },
      include: { series: true, supplies: true },
    });
    return NextResponse.json({ ok: true, video: videoWithSupplies || video, suppliesWarning: supRes.warning });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur serveur lors de la publication.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}


export async function PATCH(req: NextRequest) {
  try {
    if (!(await isAdminAuthorized(req))) {
      return NextResponse.json({ error: "Acces refuse (compte ADMIN requis)" }, { status: 403 });
    }

    const body = await req.json();
    const id = String(body?.id || "").trim();
    const type = body?.type === "series" ? "series" : "video";
    if (!id) {
      return NextResponse.json({ error: "id requis pour la modification." }, { status: 400 });
    }

    const db = prisma as any;

    if (type === "series") {
      const title = String(body.title || "").trim();
      if (!title) return NextResponse.json({ error: "Titre de serie requis." }, { status: 400 });

      const series = await db.series.update({
        where: { id },
        data: {
          title,
          description: body.description !== undefined ? String(body.description) : "",
          category: normalizeCategory(body.category),
          coverImage: body.coverImage ? String(body.coverImage).trim() : null,
          introVideo: body.introVideo ? String(body.introVideo).trim() : null,
          isFeatured: Boolean(body.isFeatured),
        },
      });
      return NextResponse.json({ ok: true, series });
    }

    const title = String(body.title || "").trim();
    const videoUrl = String(body.videoUrl || "").trim();
    if (!title || !videoUrl) {
      return NextResponse.json({ error: "Titre et URL/UID video requis." }, { status: 400 });
    }

    const thumb = body.thumbnailUrl
      ? String(body.thumbnailUrl).trim()
      : body.thumbnail
      ? String(body.thumbnail).trim()
      : "/uploads/default-thumb.jpg";

    const seriesId = body.seriesId ? String(body.seriesId) : null;

    const video = await db.video.update({
      where: { id },
      data: {
        title,
        description: body.description !== undefined ? String(body.description) : "",
        category: normalizeCategory(body.category),
        level: body.level ? String(body.level).trim() : "Debutant",
        thumbnail: thumb,
        thumbnailUrl: body.thumbnailUrl ? String(body.thumbnailUrl).trim() : null,
        videoUrl,
        introVideoUrl: body.introVideoUrl ? String(body.introVideoUrl).trim() : null,
        patternPdfUrl: body.patternPdfUrl ? String(body.patternPdfUrl).trim() : null,
        durationSec: Math.max(0, Number(body.durationSec || 0)),
        isStandalone: seriesId ? false : true,
        seriesId,
        episodeNumber: seriesId ? Math.max(1, Number(body.episodeNumber || 1)) : null,
      },
    });

    const supRes = await saveVideoSuppliesSafe(db, video.id, body.supplies);
    const videoWithSupplies = await db.video.findUnique({
      where: { id: video.id },
      include: { series: true, supplies: true },
    });
    return NextResponse.json({ ok: true, video: videoWithSupplies || video, suppliesWarning: supRes.warning });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erreur serveur lors de la modification.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthorized(req))) {
    return NextResponse.json({ error: "Acces refuse" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const db = prisma as any;
  if (type === "series") {
    await db.series.delete({ where: { id } });
  } else {
    await db.video.delete({ where: { id } });
  }

  return NextResponse.json({ ok: true });
}
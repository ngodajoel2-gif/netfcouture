import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSecret, getSessionFromCookies } from "@/lib/auth";

export const dynamic = "force-dynamic";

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
    db.video.findMany({ include: { series: true }, orderBy: { createdAt: "desc" } }),
  ]);

  return NextResponse.json({ series, videos });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthorized(req))) {
    return NextResponse.json({ error: "Acces refuse" }, { status: 403 });
  }

  const body = await req.json();
  const db = prisma as any;

  if (body.type === "series") {
    const series = await db.series.create({
      data: {
        title: String(body.title || "").trim(),
        description: body.description ? String(body.description) : "",
        category: String(body.category || "Couture"),
        coverImage: body.coverImage ? String(body.coverImage) : null,
        introVideo: body.introVideo ? String(body.introVideo) : null,
        isFeatured: Boolean(body.isFeatured),
      },
    });
    return NextResponse.json({ ok: true, series });
  }

  const video = await db.video.create({
    data: {
      title: String(body.title || "").trim(),
      description: body.description ? String(body.description) : "",
      category: String(body.category || "Couture"),
      thumbnailUrl: body.thumbnailUrl ? String(body.thumbnailUrl) : null,
      videoUrl: String(body.videoUrl || "").trim(),
      introVideoUrl: body.introVideoUrl ? String(body.introVideoUrl) : null,
      patternPdfUrl: body.patternPdfUrl ? String(body.patternPdfUrl) : null,
      durationSec: Math.max(0, Number(body.durationSec || 0)),
      isStandalone: body.seriesId ? false : true,
      seriesId: body.seriesId ? String(body.seriesId) : null,
      episodeNumber: body.episodeNumber ? Number(body.episodeNumber) : null,
    },
  });

  return NextResponse.json({ ok: true, video });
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
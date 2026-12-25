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

function extractStreamUid(rawUrl: string): string | null {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return null;
  if (/^[a-f0-9]{32}$/i.test(trimmed)) return trimmed.toLowerCase();
  const match = trimmed.match(/([a-f0-9]{32})/i);
  return match ? match[1].toLowerCase() : null;
}

function formatDurationClock(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

async function resolveCloudflareStreamDuration(
  videoUrl: string,
  explicitDuration?: unknown,
  explicitDurationSec?: unknown
): Promise<{ duration: string; durationSec: number }> {
  const secFromBody = Number(explicitDurationSec);
  if (Number.isFinite(secFromBody) && secFromBody > 0) {
    const durationSec = Math.round(secFromBody);
    return {
      duration: explicitDuration ? String(explicitDuration).trim() : formatDurationClock(durationSec),
      durationSec,
    };
  }

  const accountId = (process.env.CF_ACCOUNT_ID || process.env.CLOUDFLARE_ACCOUNT_ID || "").trim();
  const token = (process.env.CF_STREAM_TOKEN || process.env.CLOUDFLARE_API_TOKEN || "").trim();
  const uid = extractStreamUid(videoUrl);

  if (accountId && token && uid) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/stream/${uid}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
          cache: "no-store",
        }
      );
      if (res.ok) {
        const json = await res.json().catch(() => null);
        const cfSec = Number(json?.result?.duration || 0);
        if (Number.isFinite(cfSec) && cfSec > 0) {
          const durationSec = Math.round(cfSec);
          return { duration: formatDurationClock(durationSec), durationSec };
        }
      }
    } catch {
      // Fallback silencieux si Cloudflare est lent ou si l'encodage vient de démarrer
    } finally {
      clearTimeout(timer);
    }
  }

  const fallbackText = explicitDuration ? String(explicitDuration).trim() : "01:28";
  return { duration: fallbackText || "01:28", durationSec: 0 };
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

function parseDriveResourceLines(raw: unknown): Array<{ title: string; url: string }> {
  const text = String(raw ?? "").trim();
  if (!text) return [];
  const seen = new Set<string>();
  const out: Array<{ title: string; url: string }> = [];
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const pipeIdx = trimmed.indexOf("|");
    let title = "";
    let url = trimmed;
    if (pipeIdx > -1) {
      title = trimmed.slice(0, pipeIdx).trim();
      url = trimmed.slice(pipeIdx + 1).trim();
    }
    const urls = url.match(/https?:\/\/[^\s,]+/gi) || (url ? [url] : []);
    for (const u of urls) {
      const cleanUrl = u.trim();
      if (!cleanUrl) continue;
      const key = cleanUrl.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ title: title || "Patron / Ressource Drive", url: cleanUrl });
    }
  }
  return out;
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

    const resolvedDuration = await resolveCloudflareStreamDuration(videoUrl, body.duration, body.durationSec);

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
        patternPdfUrl: parseDriveResourceLines(body.patternPdfUrl)[0]?.url ?? null,
        duration: resolvedDuration.duration,
        durationSec: resolvedDuration.durationSec,
        isStandalone: body.seriesId ? false : true,
        seriesId: body.seriesId ? String(body.seriesId) : null,
        episodeNumber: body.episodeNumber ? Number(body.episodeNumber) : null,
      },
    });

    return NextResponse.json({ ok: true, video });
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
        patternPdfUrl: parseDriveResourceLines(body.patternPdfUrl)[0]?.url ?? null,
        durationSec: Math.max(0, Number(body.durationSec || 0)),
        isStandalone: seriesId ? false : true,
        seriesId,
        episodeNumber: seriesId ? Math.max(1, Number(body.episodeNumber || 1)) : null,
      },
    });

    return NextResponse.json({ ok: true, video });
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
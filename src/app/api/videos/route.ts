import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const db = prisma as any;
    const rawVideos = await db.video.findMany({
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      include: {
        patterns: true,
        supplies: true,
        series: {
          include: {
            videos: {
              orderBy: [{ episodeNumber: "asc" }, { createdAt: "asc" }],
              include: { patterns: true, supplies: true },
            },
          },
        },
      },
    });

    const videos = rawVideos.map((v: any) => {
      const seriesVideos = Array.isArray(v.series?.videos) ? v.series.videos : [];
      return {
        ...v,
        thumbnail: v.thumbnailUrl || v.thumbnail || "",
        seriesId: v.seriesId ?? v.series?.id ?? null,
        seriesTitle: v.series?.title ?? null,
        episodeNumber: v.episodeNumber ?? null,
        seriesEpisodes: seriesVideos.map((ep: any, idx: number) => ({
          id: ep.id,
          title: ep.title,
          description: ep.description || "",
          category: ep.category || v.category || "Couture",
          level: ep.level || v.level || "Debutant",
          duration: ep.duration || "01:28",
          thumbnail: ep.thumbnailUrl || ep.thumbnail || "",
          videoUrl: ep.videoUrl,
          episodeNumber: ep.episodeNumber ?? idx + 1,
          patterns: ep.patterns || [],
          supplies: ep.supplies || [],
        })),
      };
    });

    return NextResponse.json({ videos });
  } catch (err) {
    console.error("GET /api/videos error:", err);
    return NextResponse.json(
      { error: "Erreur lors du chargement des videos.", videos: [] },
      { status: 500 }
    );
  }
}

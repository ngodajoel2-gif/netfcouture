import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSessionFromCookies();
    if (!session?.userId) {
      return NextResponse.json({ recent: [], recommended: [] });
    }

    const recent = await prisma.watchHistory.findMany({
      where: { userId: session.userId },
      include: { video: { include: { series: true } } },
      orderBy: { updatedAt: "desc" },
      take: 10,
    });

    const categories = Array.from(new Set(recent.map((r) => r.video.category)));
    const watchedIds = recent.map((r) => r.videoId);

    const recommended = await prisma.video.findMany({
      where: {
        id: { notIn: watchedIds },
        ...(categories.length > 0 ? { category: { in: categories } } : {}),
      },
      include: { series: true },
      orderBy: { viewsCount: "desc" },
      take: 8,
    });

    return NextResponse.json({ recent, recommended });
  } catch (err) {
    console.error("Watch recent error:", err);
    return NextResponse.json({ recent: [], recommended: [] });
  }
}
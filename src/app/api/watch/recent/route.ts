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

    const db = prisma as any;
    const recent = await db.watchHistory.findMany({
      where: { userId: session.userId },
      include: { video: { include: { series: true } } },
      orderBy: { updatedAt: "desc" },
      take: 10,
    });

    const categories: string[] = Array.from(
      new Set((recent as any[]).map((r) => String(r?.video?.category || "")).filter(Boolean))
    );
    const watchedIds: string[] = (recent as any[]).map((r) => String(r?.videoId || "")).filter(Boolean);

    const recommended = await db.video.findMany({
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
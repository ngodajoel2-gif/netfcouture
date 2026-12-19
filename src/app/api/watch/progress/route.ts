import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session?.userId) {
      return NextResponse.json({ error: "Non connecte" }, { status: 401 });
    }

    const body = await req.json();
    const videoId = String(body.videoId || "");
    const progressSeconds = Math.max(0, Math.floor(Number(body.progressSeconds || 0)));
    const durationSeconds = Math.max(0, Math.floor(Number(body.durationSeconds || 0)));

    if (!videoId) {
      return NextResponse.json({ error: "videoId requis" }, { status: 400 });
    }

    const completed = durationSeconds > 0 && progressSeconds / durationSeconds >= 0.9;
    const db = prisma as any;

    const entry = await db.watchHistory.upsert({
      where: { userId_videoId: { userId: session.userId, videoId } },
      update: { progressSeconds, durationSeconds, completed },
      create: {
        userId: session.userId,
        videoId,
        progressSeconds,
        durationSeconds,
        completed,
      },
    });

    return NextResponse.json({ ok: true, entry });
  } catch (err) {
    console.error("Watch progress error:", err);
    return NextResponse.json({ error: "Erreur sauvegarde progression" }, { status: 500 });
  }
}
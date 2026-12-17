import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const videos = await prisma.video.findMany({
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      include: {
        patterns: true,
        supplies: true,
      },
    });

    return NextResponse.json({ videos });
  } catch (err) {
    console.error("GET /api/videos error:", err);
    return NextResponse.json(
      { error: "Erreur lors du chargement des vidéos.", videos: [] },
      { status: 500 }
    );
  }
}
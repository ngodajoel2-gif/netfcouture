import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const db = prisma as any;
    const { searchParams } = new URL(req.url);
    const videoId = searchParams.get("videoId");

    const posts = await db.communityPost.findMany({
      where: videoId ? { videoId } : undefined,
      include: {
        user: { select: { id: true, name: true, email: true } },
        comments: {
          include: { user: { select: { id: true, name: true } } },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        _count: { select: { likes: true, comments: true } },
      },
      orderBy: [{ likesCount: "desc" }, { createdAt: "desc" }],
      take: 50,
    });

    return NextResponse.json({ posts });
  } catch (err) {
    console.error("GET /api/community error:", err);
    return NextResponse.json({ posts: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session?.userId) {
      return NextResponse.json({ error: "Connectez-vous pour partager une creation." }, { status: 401 });
    }

    const db = prisma as any;
    const body = await req.json();
    const title = String(body.title || "").trim();
    const imageUrl = String(body.imageUrl || "").trim();

    if (!title || !imageUrl) {
      return NextResponse.json({ error: "Titre et URL de la photo requis." }, { status: 400 });
    }

    const post = await db.communityPost.create({
      data: {
        userId: session.userId,
        videoId: body.videoId ? String(body.videoId) : null,
        title,
        description: body.description ? String(body.description) : null,
        imageUrl,
        fabricUsed: body.fabricUsed ? String(body.fabricUsed) : null,
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ ok: true, post });
  } catch (err) {
    console.error("POST /api/community error:", err);
    return NextResponse.json({ error: "Erreur lors de la publication." }, { status: 500 });
  }
}
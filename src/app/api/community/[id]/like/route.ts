import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/auth";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionFromCookies();
    if (!session?.userId) {
      return NextResponse.json({ error: "Non connecte" }, { status: 401 });
    }

    const { id: postId } = await context.params;
    const db = prisma as any;

    const existing = await db.communityLike.findUnique({
      where: { postId_userId: { postId, userId: session.userId } },
    });

    if (existing) {
      await db.communityLike.delete({ where: { id: existing.id } });
    } else {
      await db.communityLike.create({ data: { postId, userId: session.userId } });
    }

    const likesCount = await db.communityLike.count({ where: { postId } });
    await db.communityPost.update({ where: { id: postId }, data: { likesCount } });

    return NextResponse.json({ ok: true, liked: !existing, likesCount });
  } catch (err) {
    console.error("Like error:", err);
    return NextResponse.json({ error: "Erreur like" }, { status: 500 });
  }
}
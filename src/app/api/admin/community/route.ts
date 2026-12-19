import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSecret, getSessionFromCookies } from "@/lib/auth";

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
  const posts = await db.communityPost.findMany({
    include: {
      user: { select: { id: true, name: true, email: true } },
      _count: { select: { likes: true, comments: true } },
    },
    orderBy: [{ likesCount: "desc" }, { viewsCount: "desc" }, { createdAt: "desc" }],
  });

  const allComments = await db.communityComment.findMany({ select: { userId: true } });
  const activeUserIds = new Set([
    ...posts.map((p: any) => p.userId),
    ...allComments.map((c: any) => c.userId),
  ]);

  const totalViews = posts.reduce((acc: number, p: any) => acc + (p.viewsCount || 0), 0);
  const totalLikes = posts.reduce((acc: number, p: any) => acc + (p._count?.likes ?? p.likesCount ?? 0), 0);
  const totalComments = posts.reduce((acc: number, p: any) => acc + (p._count?.comments ?? 0), 0);

  return NextResponse.json({
    stats: {
      totalPosts: posts.length,
      activeMembers: activeUserIds.size,
      totalViews,
      totalLikes,
      totalComments,
    },
    posts: posts.map((p: any) => ({
      id: p.id,
      title: p.title,
      imageUrl: p.imageUrl,
      fabricUsed: p.fabricUsed,
      viewsCount: p.viewsCount || 0,
      likesCount: p._count?.likes ?? p.likesCount ?? 0,
      commentsCount: p._count?.comments ?? 0,
      authorName: p.user?.name || "Membre",
      authorEmail: p.user?.email || "",
      createdAt: p.createdAt,
    })),
  });
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdminAuthorized(req))) {
    return NextResponse.json({ error: "Acces refuse" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id requis" }, { status: 400 });
  }

  const db = prisma as any;
  await db.communityPost.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
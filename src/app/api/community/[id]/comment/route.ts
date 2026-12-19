import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionFromCookies();
    if (!session?.userId) {
      return NextResponse.json({ error: "Non connecte" }, { status: 401 });
    }

    const { id: postId } = await context.params;
    const body = await req.json();
    const content = String(body.content || "").trim();
    if (!content) {
      return NextResponse.json({ error: "Commentaire vide." }, { status: 400 });
    }

    const db = prisma as any;
    const comment = await db.communityComment.create({
      data: { postId, userId: session.userId, content },
      include: { user: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ ok: true, comment });
  } catch (err) {
    console.error("Comment error:", err);
    return NextResponse.json({ error: "Erreur commentaire" }, { status: 500 });
  }
}
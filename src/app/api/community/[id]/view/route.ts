import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await context.params;
    const db = prisma as any;
    const updated = await db.communityPost.update({
      where: { id: postId },
      data: { viewsCount: { increment: 1 } },
      select: { id: true, viewsCount: true },
    });
    return NextResponse.json({ ok: true, viewsCount: updated.viewsCount });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
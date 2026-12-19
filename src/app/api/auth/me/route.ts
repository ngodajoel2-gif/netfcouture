import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value || "";
    const authHeader = req.headers.get("authorization") || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const rawToken = cookieToken || bearerToken;

    if (!rawToken) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const session = verifySessionToken(rawToken);
    if (!session?.userId) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isSubscribed: true,
        subscriptionEndsAt: true,
        hasVideos: true,
        hasPatterns: true,
        hasCommunity: true,
        hasAdFree: true,
        draftVideos: true,
        draftPatterns: true,
        draftCommunity: true,
        draftAdFree: true,
        draftDonationPlatform: true,
        draftDonationCreator: true,
      },
    });

    if (!user) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const isActive =
      Boolean(user.isSubscribed) &&
      (!user.subscriptionEndsAt || new Date(user.subscriptionEndsAt) > new Date());

    return NextResponse.json({
      user: {
        ...user,
        isActiveSubscriber: isActive,
        subscriptionEnd: user.subscriptionEndsAt,
      },
    });
  } catch (err) {
    console.error("Auth me error:", err);
    return NextResponse.json({ user: null }, { status: 200 });
  }
}
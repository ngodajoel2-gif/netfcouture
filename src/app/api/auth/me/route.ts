import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

function jsonNoStore(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  });
}

export async function GET(req: NextRequest) {
  try {
    const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value || "";
    const authHeader = req.headers.get("authorization") || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const rawToken = cookieToken || bearerToken;

    if (!rawToken) {
      return jsonNoStore({ authenticated: false, user: null });
    }

    const session = verifySessionToken(rawToken);
    if (!session?.userId) {
      return jsonNoStore({ authenticated: false, user: null });
    }

    const user: any = await (prisma as any).user.findUnique({
      where: { id: session.userId },
    });

    if (!user) {
      return jsonNoStore({ authenticated: false, user: null });
    }

    const isActive =
      Boolean(user.isSubscribed) &&
      (!user.subscriptionEndsAt || new Date(user.subscriptionEndsAt) > new Date());

    return jsonNoStore({ authenticated: true, user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isSubscribed: Boolean(user.isSubscribed),
        isActiveSubscriber: isActive,
        subscriptionEnd: user.subscriptionEndsAt,
        hasVideos: isActive && Boolean(user.hasVideos),
        hasPatterns: isActive && Boolean(user.hasPatterns),
        hasCommunity: isActive && Boolean(user.hasCommunity),
        hasAdFree: isActive && Boolean(user.hasAdFree),
        draftVideos: Boolean(user.draftVideos),
        draftPatterns: Boolean(user.draftPatterns),
        draftCommunity: Boolean(user.draftCommunity),
        draftAdFree: Boolean(user.draftAdFree),
        draftDonPlatform: user.draftDonPlatform ?? 0,
        draftDonCreator: user.draftDonCreator ?? 0,
      },
    });
  } catch (err) {
    console.error("Auth me error:", err);
    return jsonNoStore({ authenticated: false, user: null });
  }
}
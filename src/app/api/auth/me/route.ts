import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionCookieName, verifySessionToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const cookieToken = req.cookies.get(getSessionCookieName())?.value || "";
    const authHeader = req.headers.get("authorization") || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const rawToken = cookieToken || bearerToken;

    const session = verifySessionToken(rawToken);
    if (!session) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        name: true,
        isSubscribed: true,
        subscriptionEndsAt: true,
        shopifyCustomerId: true,
      },
    });

    if (!dbUser) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
    }

    const isActive =
      Boolean(dbUser.isSubscribed) &&
      (!dbUser.subscriptionEndsAt || new Date(dbUser.subscriptionEndsAt) > new Date());

    return NextResponse.json({
      authenticated: true,
      user: {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        isActiveSubscriber: isActive,
        subscriptionEnd: dbUser.subscriptionEndsAt,
        shopifyCustomerId: dbUser.shopifyCustomerId,
      },
    });
  } catch (err) {
    console.error("Auth me error:", err);
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
}
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "netfcouture_session";

function verifyToken(token: string): { userId?: string } | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const secret = process.env.AUTH_SECRET || process.env.SESSION_SECRET || "netfcouture-dev-secret";
  const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  if (sig !== expectedSig) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (parsed.exp && Number(parsed.exp) < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  try {
    const cookieToken = req.cookies.get(COOKIE_NAME)?.value || "";
    const authHeader = req.headers.get("authorization") || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const rawToken = cookieToken || bearerToken;

    const session = verifyToken(rawToken);
    if (!session?.userId) {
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
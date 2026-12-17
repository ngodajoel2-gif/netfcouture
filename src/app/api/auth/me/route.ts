import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        name: true,
        isActiveSubscriber: true,
        subscriptionEnd: true,
      },
    });

    if (!dbUser) {
      return NextResponse.json({ user: null }, { status: 200 });
    }

    const now = new Date();
    const active =
      dbUser.isActiveSubscriber &&
      (!dbUser.subscriptionEnd || new Date(dbUser.subscriptionEnd) > now);

    return NextResponse.json({
      user: {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        isActiveSubscriber: active,
        subscriptionEnd: dbUser.subscriptionEnd,
      },
    });
  } catch (err) {
    console.error("Session check error:", err);
    return NextResponse.json({ user: null }, { status: 200 });
  }
}
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, signSessionToken, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Veuillez renseigner votre adresse e-mail et votre mot de passe." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(password, user.password)) {
      return NextResponse.json(
        { error: "Identifiants invalides." },
        { status: 401 }
      );
    }

    const isActive =
      Boolean(user.isSubscribed) &&
      (!user.subscriptionEndsAt || new Date(user.subscriptionEndsAt) > new Date());

    const token = signSessionToken(
      {
        userId: user.id,
        email: user.email,
        isActiveSubscriber: isActive,
      },
      60 * 60 * 24 * 30
    );

    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isActiveSubscriber: isActive,
        subscriptionEnd: user.subscriptionEndsAt,
        hasVideos: user.hasVideos || isActive,
        hasPatterns: user.hasPatterns || isActive,
        hasCommunity: user.hasCommunity || isActive,
        hasAdFree: user.hasAdFree || isActive,
      },
      token,
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Erreur lors de la connexion." }, { status: 500 });
  }
}
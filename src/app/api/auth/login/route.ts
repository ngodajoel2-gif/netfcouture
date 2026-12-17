import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth";

const COOKIE_NAME = "netfcouture_session";

function signToken(payload: Record<string, unknown>): string {
  const secret = process.env.AUTH_SECRET || process.env.SESSION_SECRET || "netfcouture-dev-secret";
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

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

    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      isActiveSubscriber: isActive,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        isActiveSubscriber: isActive,
        subscriptionEnd: user.subscriptionEndsAt,
      },
      token,
    });

    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Erreur lors de la connexion." }, { status: 500 });
  }
}
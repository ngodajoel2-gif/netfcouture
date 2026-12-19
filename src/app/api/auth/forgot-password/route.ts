import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();

    if (!email) {
      return NextResponse.json({ error: "Veuillez entrer votre adresse e-mail." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "Aucun compte trouve avec cet e-mail." }, { status: 404 });
    }

    const code = "COUTURE-" + crypto.randomInt(1000, 9999);
    const hashed = hashPassword(code);

    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashed },
    });

    return NextResponse.json({
      ok: true,
      tempPassword: code,
      message: "Mot de passe temporaire genere. Copiez-le et connectez-vous immediatement.",
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Erreur lors de la reinitialisation." }, { status: 500 });
  }
}
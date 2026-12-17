import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

function verifySessionToken(token: string): { userId?: string; email?: string } | null {
  try {
    const secret = process.env.JWT_SECRET || "";
    if (!secret || !token) return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const data = `${header}.${payload}`;
    const expected = crypto
      .createHmac("sha256", secret)
      .update(data)
      .digest("base64url");
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (decoded?.exp && Date.now() > decoded.exp * 1000) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const baseCheckoutUrl =
    process.env.SHOPIFY_CHECKOUT_URL ||
    process.env.NEXT_PUBLIC_SHOPIFY_CHECKOUT_URL ||
    "https://ta-boutique.myshopify.com";

  let email = "";

  const authHeader = req.headers.get("authorization") || "";
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const cookieToken = req.cookies.get("netfcouture_token")?.value || "";
  const session = verifySessionToken(bearerToken || cookieToken);

  if (session?.email) {
    email = String(session.email).trim().toLowerCase();
  } else if (session?.userId) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: String(session.userId) },
        select: { email: true },
      });
      if (user?.email) email = user.email.trim().toLowerCase();
    } catch {
      // ignorer si non trouvé
    }
  }

  try {
    const targetUrl = new URL(baseCheckoutUrl);
    if (email) {
      targetUrl.searchParams.set("checkout[email]", email);
    }
    return NextResponse.redirect(targetUrl.toString(), { status: 307 });
  } catch {
    const sep = baseCheckoutUrl.includes("?") ? "&" : "?";
    const fallbackUrl = email
      ? `${baseCheckoutUrl}${sep}checkout[email]=${encodeURIComponent(email)}`
      : baseCheckoutUrl;
    return NextResponse.redirect(fallbackUrl, { status: 307 });
  }
}
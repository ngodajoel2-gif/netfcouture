import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "netfcouture_session";

function verifySessionToken(token: string): { userId?: string; email?: string } | null {
  try {
    if (!token || !token.includes(".")) return null;
    const [encoded, sig] = token.split(".");
    if (!encoded || !sig) return null;
    const secret =
      process.env.AUTH_SECRET ||
      process.env.SESSION_SECRET ||
      process.env.JWT_SECRET ||
      "netfcouture-dev-secret";
    const expectedSig = crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (parsed?.exp && Number(parsed.exp) < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const rawCheckoutUrl =
    process.env.SHOPIFY_CHECKOUT_URL ||
    process.env.NEXT_PUBLIC_SHOPIFY_CHECKOUT_URL ||
    "https://ta-boutique.myshopify.com";

  const returnUrl = `${req.nextUrl.origin}/?checkout=return`;
  const queryEmail = (req.nextUrl.searchParams.get("email") || "").trim().toLowerCase();

  let email = queryEmail;
  if (!email) {
    const authHeader = req.headers.get("authorization") || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const cookieToken = req.cookies.get(COOKIE_NAME)?.value || "";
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
        // ignorer
      }
    }
  }

  try {
    const target = new URL(rawCheckoutUrl);
    if (email) {
      target.searchParams.set("checkout[email]", email);
    }
    target.searchParams.set("return_to", returnUrl);
    return NextResponse.redirect(target.toString(), { status: 307 });
  } catch {
    const sep = rawCheckoutUrl.includes("?") ? "&" : "?";
    const params = new URLSearchParams();
    if (email) params.set("checkout[email]", email);
    params.set("return_to", returnUrl);
    return NextResponse.redirect(`${rawCheckoutUrl}${sep}${params.toString()}`, { status: 307 });
  }
}
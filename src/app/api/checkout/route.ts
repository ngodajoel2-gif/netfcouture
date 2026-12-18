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
  const sp = req.nextUrl.searchParams;
  const wantVideos = sp.get("videos") !== "0";
  const wantPatterns = sp.get("patterns") === "1";
  const wantCommunity = sp.get("community") === "1";
  const wantAdFree = sp.get("adFree") === "1";
  const wantPlatformDonation = sp.get("donationPlatform") === "1";
  const creatorDonationQty = Math.max(0, Math.min(20, Number(sp.get("donationCreator") || "0") || 0));

  const rawPromo = (sp.get("promo") || "").trim().toUpperCase();
  const envPromo = (process.env.SHOPIFY_PROMO_CODE || "GODA").trim().toUpperCase();
  const promoCode = rawPromo === "1" || rawPromo === "TRUE" ? envPromo : rawPromo;

  const sellingPlanId = (process.env.SHOPIFY_SELLING_PLAN_ID || "").trim();

  const vVideos = (process.env.SHOPIFY_VARIANT_VIDEOS || "").trim();
  const vPatterns = (process.env.SHOPIFY_VARIANT_PATTERNS || "").trim();
  const vCommunity = (process.env.SHOPIFY_VARIANT_COMMUNITY || "").trim();
  const vAdFree = (process.env.SHOPIFY_VARIANT_ADFREE || "").trim();
  const vDonPlatform = (process.env.SHOPIFY_VARIANT_DONATION_PLATFORM || "").trim();
  const vDonCreator = (process.env.SHOPIFY_VARIANT_DONATION_CREATOR || "").trim();

  // Toutes les options sont en abonnement mensuel (y compris les dons)
  const items: Array<{ id: string; quantity: number; isSubscription: boolean }> = [];
  if (wantVideos && vVideos) items.push({ id: vVideos, quantity: 1, isSubscription: true });
  if (wantPatterns && vPatterns) items.push({ id: vPatterns, quantity: 1, isSubscription: true });
  if (wantCommunity && vCommunity) items.push({ id: vCommunity, quantity: 1, isSubscription: true });
  if (wantAdFree && vAdFree) items.push({ id: vAdFree, quantity: 1, isSubscription: true });
  if (wantPlatformDonation && vDonPlatform) items.push({ id: vDonPlatform, quantity: 1, isSubscription: true });
  if (creatorDonationQty > 0 && vDonCreator) items.push({ id: vDonCreator, quantity: creatorDonationQty, isSubscription: true });

  if (items.length === 0 && vVideos) {
    items.push({ id: vVideos, quantity: 1, isSubscription: true });
  }

  const rawDomain = (process.env.SHOPIFY_DOMAIN || "jngoda.com")
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");

  let email = (sp.get("email") || "").trim().toLowerCase();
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
      } catch {}
    }
  }

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL ||
    req.nextUrl.origin ||
    "https://netfcouture-production.up.railway.app"
  )
    .trim()
    .replace(/\/+$/, "");

  const returnUrl = `${appUrl}/?checkout=return`;

  const checkoutUrl = new URL(`https://${rawDomain}/checkout`);
  if (email) checkoutUrl.searchParams.set("checkout[email]", email);
  checkoutUrl.searchParams.set("return_to", returnUrl);

  const returnToAfterAdd = promoCode
    ? `/discount/${encodeURIComponent(promoCode)}?redirect=${encodeURIComponent(
        checkoutUrl.pathname + checkoutUrl.search
      )}`
    : checkoutUrl.pathname + checkoutUrl.search;

  const addUrl = new URL(`https://${rawDomain}/cart/add`);
  items.forEach((item, index) => {
    addUrl.searchParams.set(`items[${index}][id]`, item.id);
    addUrl.searchParams.set(`items[${index}][quantity]`, String(item.quantity));
    if (item.isSubscription && sellingPlanId) {
      addUrl.searchParams.set(`items[${index}][selling_plan]`, sellingPlanId);
    }
  });
  addUrl.searchParams.set("return_to", returnToAfterAdd);

  // Vider le panier avant d'ajouter pour éviter les doublons de quantité
  const clearUrl = new URL(`https://${rawDomain}/cart/clear`);
  clearUrl.searchParams.set("return_to", addUrl.pathname + addUrl.search);

  return NextResponse.redirect(clearUrl.toString(), { status: 307 });
}

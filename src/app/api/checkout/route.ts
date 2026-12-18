import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "netfcouture_session";

// Nouveaux selling_plan_id distincts par produit (avec surcharge possible via variables Railway)
const SELLING_PLANS = {
  videos: (process.env.SHOPIFY_SELLING_PLAN_VIDEOS || "11816370426").trim(),
  patterns: (process.env.SHOPIFY_SELLING_PLAN_PATTERNS || "11816403194").trim(),
  community: (process.env.SHOPIFY_SELLING_PLAN_COMMUNITY || "11816435962").trim(),
  adFree: (process.env.SHOPIFY_SELLING_PLAN_ADFREE || "11816468730").trim(),
  donationPlatform: (process.env.SHOPIFY_SELLING_PLAN_DONATION_PLATFORM || "11816501498").trim(),
  donationCreator: (process.env.SHOPIFY_SELLING_PLAN_DONATION_CREATOR || "11816534266").trim(),
};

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
  const platformDonationQty = Math.max(0, Math.min(500, Math.floor(Number(sp.get("donationPlatform") || "0") || 0)));
  const creatorDonationQty = Math.max(0, Math.min(500, Math.floor(Number(sp.get("donationCreator") || "0") || 0)));

  const rawPromo = (sp.get("promo") || "").trim().toUpperCase();
  const envPromo = (process.env.SHOPIFY_PROMO_CODE || "GODA").trim().toUpperCase();
  const promoCode = rawPromo === "1" || rawPromo === "TRUE" ? envPromo : rawPromo;

  const vVideos = (process.env.SHOPIFY_VARIANT_VIDEOS || "68989487087866").trim();
  const vPatterns = (process.env.SHOPIFY_VARIANT_PATTERNS || "68989522739450").trim();
  const vCommunity = (process.env.SHOPIFY_VARIANT_COMMUNITY || "68989544628474").trim();
  const vAdFree = (process.env.SHOPIFY_VARIANT_ADFREE || "68989571989754").trim();
  const vDonPlatform = (process.env.SHOPIFY_VARIANT_DONATION_PLATFORM || "68989588308218").trim();
  const vDonCreator = (process.env.SHOPIFY_VARIANT_DONATION_CREATOR || "68989625008378").trim();

  const items: Array<{ id: string; quantity: number; selling_plan: string }> = [];
  const pushItem = (variantId: string, quantity: number, sellingPlanId: string) => {
    if (!variantId || quantity <= 0 || !sellingPlanId) return;
    items.push({ id: variantId, quantity, selling_plan: sellingPlanId });
  };

  if (wantVideos) pushItem(vVideos, 1, SELLING_PLANS.videos);
  if (wantPatterns) pushItem(vPatterns, 1, SELLING_PLANS.patterns);
  if (wantCommunity) pushItem(vCommunity, 1, SELLING_PLANS.community);
  if (wantAdFree) pushItem(vAdFree, 1, SELLING_PLANS.adFree);
  if (platformDonationQty > 0) pushItem(vDonPlatform, platformDonationQty, SELLING_PLANS.donationPlatform);
  if (creatorDonationQty > 0) pushItem(vDonCreator, creatorDonationQty, SELLING_PLANS.donationCreator);

  if (items.length === 0) pushItem(vVideos, 1, SELLING_PLANS.videos);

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

  const finalPath = promoCode
    ? `/discount/${encodeURIComponent(promoCode)}?redirect=${encodeURIComponent(
        checkoutUrl.pathname + checkoutUrl.search
      )}`
    : checkoutUrl.pathname + checkoutUrl.search;

  const addUrl = new URL(`https://${rawDomain}/cart/add`);
  items.forEach((item, index) => {
    addUrl.searchParams.set(`items[${index}][id]`, item.id);
    addUrl.searchParams.set(`items[${index}][quantity]`, String(item.quantity));
    addUrl.searchParams.set(`items[${index}][selling_plan]`, item.selling_plan);
  });
  addUrl.searchParams.set("return_to", finalPath);

  const clearUrl = new URL(`https://${rawDomain}/cart/clear`);
  clearUrl.searchParams.set("return_to", addUrl.pathname + addUrl.search);

  return NextResponse.redirect(clearUrl.toString(), { status: 307 });
}

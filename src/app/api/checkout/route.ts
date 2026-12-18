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
  const platformDonationQty = Math.max(0, Math.min(500, Math.floor(Number(sp.get("donationPlatform") || "0") || 0)));
  const creatorDonationQty = Math.max(0, Math.min(500, Math.floor(Number(sp.get("donationCreator") || "0") || 0)));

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

  const items: Array<{ id: string | number; quantity: number; selling_plan?: number }> = [];
  const planNum = sellingPlanId && /^\d+$/.test(sellingPlanId) ? Number(sellingPlanId) : undefined;

  const pushItem = (variantId: string, quantity: number) => {
    if (!variantId || quantity <= 0) return;
    const numId = /^\d+$/.test(variantId) ? Number(variantId) : variantId;
    items.push(planNum ? { id: numId, quantity, selling_plan: planNum } : { id: numId, quantity });
  };

  if (wantVideos && vVideos) pushItem(vVideos, 1);
  if (wantPatterns && vPatterns) pushItem(vPatterns, 1);
  if (wantCommunity && vCommunity) pushItem(vCommunity, 1);
  if (wantAdFree && vAdFree) pushItem(vAdFree, 1);
  if (platformDonationQty > 0 && vDonPlatform) pushItem(vDonPlatform, platformDonationQty);
  if (creatorDonationQty > 0 && vDonCreator) pushItem(vDonCreator, creatorDonationQty);

  if (items.length === 0 && vVideos) pushItem(vVideos, 1);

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

  const finalCheckoutPath = promoCode
    ? `/discount/${encodeURIComponent(promoCode)}?redirect=${encodeURIComponent(
        checkoutUrl.pathname + checkoutUrl.search
      )}`
    : checkoutUrl.pathname + checkoutUrl.search;

  const fallbackAddUrl = new URL(`https://${rawDomain}/cart/add`);
  items.forEach((item, index) => {
    fallbackAddUrl.searchParams.set(`items[${index}][id]`, String(item.id));
    fallbackAddUrl.searchParams.set(`items[${index}][quantity]`, String(item.quantity));
    if (item.selling_plan) {
      fallbackAddUrl.searchParams.set(`items[${index}][selling_plan]`, String(item.selling_plan));
    }
  });
  fallbackAddUrl.searchParams.set("return_to", finalCheckoutPath);

  const payloadJson = JSON.stringify({ items });
  const shopOrigin = `https://${rawDomain}`;
  const finalUrl = `${shopOrigin}${finalCheckoutPath}`;

  const html = `<!doctype html>
<html lang="fr">
<head><meta charset="utf-8"><title>Préparation du panier Shopify...</title></head>
<body style="background:#0e0e14;color:#fff;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;">
  <div style="text-align:center;max-width:520px;padding:24px;">
    <p id="status" style="font-size:16px;font-weight:600;">Préparation de votre formule sur Shopify…</p>
    <p id="detail" style="font-size:13px;color:#aaa;white-space:pre-wrap;text-align:left;"></p>
    <a id="fallbackLink" href="${fallbackAddUrl.toString().replace(/"/g, "&quot;")}" style="display:none;margin-top:16px;padding:10px 18px;border-radius:999px;background:#fbbf24;color:#000;font-weight:700;text-decoration:none;">Continuer vers Shopify</a>
  </div>
  <script>
    (async function () {
      const origin = ${JSON.stringify(shopOrigin)};
      const finalUrl = ${JSON.stringify(finalUrl)};
      const fallbackUrl = ${JSON.stringify(fallbackAddUrl.toString())};
      const items = ${JSON.stringify(items)};
      const statusEl = document.getElementById("status");
      const detailEl = document.getElementById("detail");
      const linkEl = document.getElementById("fallbackLink");
      const errors = [];

      try {
        await fetch(origin + "/cart/clear.js", { method: "POST", credentials: "include" });
        const batchRes = await fetch(origin + "/cart/add.js", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ items }),
        });

        if (batchRes.ok) {
          window.location.replace(finalUrl);
          return;
        }

        const batchErr = await batchRes.text().catch(() => "");
        errors.push("Lot (" + batchRes.status + "): " + batchErr);

        // Fallback article par article pour identifier la variante qui bloque
        let addedAny = false;
        for (const item of items) {
          const r = await fetch(origin + "/cart/add.js", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ items: [item] }),
          });
          if (r.ok) {
            addedAny = true;
          } else {
            const t = await r.text().catch(() => "");
            errors.push("Variante " + item.id + " (" + r.status + "): " + t);
          }
        }

        if (addedAny && errors.length === 1) {
          window.location.replace(finalUrl);
          return;
        }
      } catch (e) {
        errors.push("Réseau/CORS: " + (e && e.message ? e.message : String(e)));
      }

      statusEl.textContent = "Shopify a rejeté une ou plusieurs options";
      detailEl.textContent = errors.join("\\n");
      linkEl.style.display = "inline-block";
    })();
  </script>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

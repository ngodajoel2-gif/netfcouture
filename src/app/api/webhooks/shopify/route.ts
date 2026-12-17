import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

function verifyShopifyHmac(rawBody: string, hmacHeader: string | null, secret: string): boolean {
  if (!hmacHeader || !secret) return false;
  const computed = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("base64");
  const a = Buffer.from(computed);
  const b = Buffer.from(hmacHeader);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const hmacHeader = req.headers.get("x-shopify-hmac-sha256");
    const secret = process.env.SHOPIFY_WEBHOOK_SECRET || "";

    if (secret && !verifyShopifyHmac(rawBody, hmacHeader, secret)) {
      return NextResponse.json({ error: "Signature Shopify invalide." }, { status: 401 });
    }

    const order = JSON.parse(rawBody);
    const email = String(order.email || order.customer?.email || "").trim().toLowerCase();
    const shopifyCustomerId = order.customer?.id ? String(order.customer.id) : null;

    if (!email) {
      return NextResponse.json({ error: "E-mail client manquant dans le webhook." }, { status: 400 });
    }

    // Active l'abonnement pour 30 jours à partir d'aujourd'hui
    const endsAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          isSubscribed: true,
          subscriptionEndsAt: endsAt,
          shopifyCustomerId: shopifyCustomerId || existingUser.shopifyCustomerId,
        },
      });
    } else {
      const randomPassword = crypto.randomBytes(16).toString("hex");
      await prisma.user.create({
        data: {
          email,
          name: order.customer?.first_name
            ? `${order.customer.first_name} ${order.customer.last_name || ""}`.trim()
            : null,
          password: randomPassword,
          isSubscribed: true,
          subscriptionEndsAt: endsAt,
          shopifyCustomerId,
        },
      });
    }

    return NextResponse.json({ ok: true, email, subscriptionEndsAt: endsAt });
  } catch (err) {
    console.error("Shopify webhook error:", err);
    return NextResponse.json({ error: "Erreur traitement webhook Shopify." }, { status: 500 });
  }
}
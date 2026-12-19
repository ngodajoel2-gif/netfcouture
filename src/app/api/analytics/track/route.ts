import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const ua = req.headers.get("user-agent") || "";
    const device = /tablet|ipad/i.test(ua)
      ? "Tablette"
      : /mobi|android|iphone/i.test(ua)
        ? "Mobile"
        : "Desktop";

    const country =
      req.headers.get("cf-ipcountry") ||
      req.headers.get("x-vercel-ip-country") ||
      req.headers.get("x-country-code") ||
      "Inconnu";

    const session = await getSessionFromCookies().catch(() => null);
    const db = prisma as any;

    await db.analyticsEvent.create({
      data: {
        userId: session?.userId || null,
        eventType: String(body.eventType || "VISIT"),
        device,
        country: country.toUpperCase(),
        path: String(body.path || "/"),
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
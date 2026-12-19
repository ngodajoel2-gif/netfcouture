import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      draftVideos: true,
      draftPatterns: true,
      draftCommunity: true,
      draftAdFree: true,
      draftDonPlatform: true,
      draftDonCreator: true,
      draftPromoCode: true,
      hasVideos: true,
      hasPatterns: true,
      hasCommunity: true,
      hasAdFree: true,
    },
  });

  return NextResponse.json({ draft: dbUser });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  const body = await req.json();
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      draftVideos: Boolean(body.videos ?? true),
      draftPatterns: Boolean(body.patterns),
      draftCommunity: Boolean(body.community),
      draftAdFree: Boolean(body.adFree),
      draftDonPlatform: Math.max(0, Math.min(500, Math.floor(Number(body.donationPlatform) || 0))),
      draftDonCreator: Math.max(0, Math.min(500, Math.floor(Number(body.donationCreator) || 0))),
      draftPromoCode: typeof body.promo === 'string' ? body.promo.trim().toUpperCase() : 'GODA',
      lastCheckoutAt: body.markCheckout ? new Date() : undefined,
    },
    select: {
      draftVideos: true,
      draftPatterns: true,
      draftCommunity: true,
      draftAdFree: true,
      draftDonPlatform: true,
      draftDonCreator: true,
      draftPromoCode: true,
    },
  });

  return NextResponse.json({ ok: true, draft: updated });
}

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromCookies } from '@/lib/auth';

async function getSessionUser() {
  const session = await getSessionFromCookies();
  if (!session) return null;
  return prisma.user.findUnique({ where: { id: session.userId } });
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non authentifie' }, { status: 401 });

  return NextResponse.json({
    draft: {
      draftVideos: user.draftVideos,
      draftPatterns: user.draftPatterns,
      draftCommunity: user.draftCommunity,
      draftAdFree: user.draftAdFree,
      draftDonPlatform: user.draftDonPlatform,
      draftDonCreator: user.draftDonCreator,
      draftPromoCode: user.draftPromoCode,
      hasVideos: user.hasVideos || user.isSubscribed,
      hasPatterns: user.hasPatterns || user.isSubscribed,
      hasCommunity: user.hasCommunity || user.isSubscribed,
      hasAdFree: user.hasAdFree || user.isSubscribed,
    },
  });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Non authentifie' }, { status: 401 });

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
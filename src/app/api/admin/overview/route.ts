import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionFromCookies, getAdminSecret } from '@/lib/auth';

export async function GET(req: Request) {
  const session = await getSessionFromCookies();
  const headerSecret = req.headers.get('x-admin-secret');
  const hasSecretAccess = Boolean(headerSecret && headerSecret === getAdminSecret());

  let isAuthorized = hasSecretAccess;
  if (!isAuthorized && session) {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { role: true },
    });
    isAuthorized = dbUser?.role === 'ADMIN';
  }

  if (!isAuthorized) {
    return NextResponse.json({ error: 'Acces refuse' }, { status: 403 });
  }

  const [
    totalUsers,
    activeMembers,
    videosCount,
    patternsCount,
    communityCount,
    adFreeCount,
    recentUsers,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isSubscribed: true } }),
    prisma.user.count({ where: { OR: [{ hasVideos: true }, { isSubscribed: true }] } }),
    prisma.user.count({ where: { OR: [{ hasPatterns: true }, { isSubscribed: true }] } }),
    prisma.user.count({ where: { OR: [{ hasCommunity: true }, { isSubscribed: true }] } }),
    prisma.user.count({ where: { OR: [{ hasAdFree: true }, { isSubscribed: true }] } }),
    prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 25,
      select: {
        id: true,
        name: true,
        email: true,
        isSubscribed: true,
        hasVideos: true,
        hasPatterns: true,
        hasCommunity: true,
        hasAdFree: true,
        draftPatterns: true,
        draftCommunity: true,
        draftAdFree: true,
        draftDonPlatform: true,
        draftDonCreator: true,
        createdAt: true,
      },
    }),
  ]);

  const estimatedMRR =
    videosCount * 5 + patternsCount * 4 + communityCount * 3 + adFreeCount * 4;

  const pendingDrafts = recentUsers.filter(
    (u) =>
      !u.isSubscribed &&
      (u.draftPatterns ||
        u.draftCommunity ||
        u.draftAdFree ||
        u.draftDonPlatform > 0 ||
        u.draftDonCreator > 0)
  ).length;

  return NextResponse.json({
    stats: {
      totalUsers,
      activeMembers,
      conversionRate: totalUsers > 0 ? Math.round((activeMembers / totalUsers) * 100) : 0,
      estimatedMRR,
      pendingDrafts,
      breakdown: {
        videos: videosCount,
        patterns: patternsCount,
        community: communityCount,
        adFree: adFreeCount,
      },
    },
    users: recentUsers.map((u) => ({ ...u, isActive: u.isSubscribed })),
  });
}
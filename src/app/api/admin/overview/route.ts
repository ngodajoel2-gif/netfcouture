import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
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
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { hasVideos: true } }),
    prisma.user.count({ where: { hasPatterns: true } }),
    prisma.user.count({ where: { hasCommunity: true } }),
    prisma.user.count({ where: { hasAdFree: true } }),
    prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 25,
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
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
      !u.isActive &&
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
    users: recentUsers,
  });
}

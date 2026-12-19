import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSecret, getSessionFromCookies } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function isAdminAuthorized(req: NextRequest): Promise<boolean> {
  const secret = req.headers.get("x-admin-secret");
  if (secret && secret === getAdminSecret()) return true;
  const session = await getSessionFromCookies();
  if (!session?.userId) return false;
  const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { role: true } });
  return user?.role === "ADMIN";
}

export async function GET(req: NextRequest) {
  if (!(await isAdminAuthorized(req))) {
    return NextResponse.json({ error: "Acces refuse" }, { status: 403 });
  }

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [users, eventsToday, allEvents, watchAll, topVideos] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: { watchHistory: true },
    }),
    prisma.analyticsEvent.findMany({ where: { createdAt: { gte: startOfToday } } }),
    prisma.analyticsEvent.findMany({ take: 2000, orderBy: { createdAt: "desc" } }),
    prisma.watchHistory.findMany(),
    prisma.video.findMany({ orderBy: { viewsCount: "desc" }, take: 5, include: { series: true } }),
  ]);

  const totalMembers = users.length;
  const activeSubscribers = users.filter((u) => u.isSubscribed).length;
  const conversionRate = totalMembers > 0 ? Math.round((activeSubscribers / totalMembers) * 100) : 0;
  const savedDrafts = users.filter(
    (u) => u.draftPatterns || u.draftCommunity || u.draftAdFree || (u.draftDonationPlatform || 0) > 0 || (u.draftDonationCreator || 0) > 0
  ).length;

  const totalWatchSeconds = watchAll.reduce((acc, w) => acc + (w.progressSeconds || 0), 0);
  const totalWatchHours = Math.round((totalWatchSeconds / 3600) * 10) / 10;

  const devicesMap: Record<string, number> = {};
  const countriesMap: Record<string, number> = {};
  for (const ev of allEvents) {
    devicesMap[ev.device] = (devicesMap[ev.device] || 0) + 1;
    countriesMap[ev.country] = (countriesMap[ev.country] || 0) + 1;
  }

  const activeUsersToday = new Set(eventsToday.map((e) => e.userId).filter(Boolean)).size;

  const memberList = users.slice(0, 50).map((u) => {
    const sec = u.watchHistory.reduce((acc, w) => acc + (w.progressSeconds || 0), 0);
    return {
      id: u.id,
      name: u.name || "Membre",
      email: u.email,
      role: u.role,
      isSubscribed: u.isSubscribed,
      hasVideos: u.hasVideos,
      hasPatterns: u.hasPatterns,
      hasCommunity: u.hasCommunity,
      hasAdFree: u.hasAdFree,
      draftDonationPlatform: u.draftDonationPlatform || 0,
      draftDonationCreator: u.draftDonationCreator || 0,
      watchHours: Math.round((sec / 3600) * 10) / 10,
    };
  });

  return NextResponse.json({
    kpis: {
      totalMembers,
      activeSubscribers,
      conversionRate,
      savedDrafts,
      totalWatchHours,
      visitsToday: eventsToday.length,
      activeUsersToday,
      mrrEstimated: activeSubscribers * 12,
    },
    perks: {
      videos: users.filter((u) => u.hasVideos || u.isSubscribed).length,
      patterns: users.filter((u) => u.hasPatterns || u.isSubscribed).length,
      community: users.filter((u) => u.hasCommunity || u.isSubscribed).length,
      adFree: users.filter((u) => u.hasAdFree || u.isSubscribed).length,
    },
    devices: Object.entries(devicesMap).map(([name, count]) => ({ name, count })),
    countries: Object.entries(countriesMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    topVideos,
    members: memberList,
  });
}
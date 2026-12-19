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

  const db = prisma as any;
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [users, eventsToday, allEvents, watchAll, topVideos] = await Promise.all([
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      include: { watchHistory: true },
    }),
    db.analyticsEvent.findMany({ where: { createdAt: { gte: startOfToday } } }),
    db.analyticsEvent.findMany({ take: 2000, orderBy: { createdAt: "desc" } }),
    db.watchHistory.findMany(),
    db.video.findMany({ orderBy: { viewsCount: "desc" }, take: 5, include: { series: true } }),
  ]);

  const totalMembers = users.length;
  const activeSubscribers = users.filter((u: any) => u.isSubscribed).length;
  const conversionRate = totalMembers > 0 ? Math.round((activeSubscribers / totalMembers) * 100) : 0;
  const savedDrafts = users.filter(
    (u: any) =>
      u.draftPatterns ||
      u.draftCommunity ||
      u.draftAdFree ||
      (u.draftDonPlatform || 0) > 0 ||
      (u.draftDonCreator || 0) > 0
  ).length;

  const totalWatchSeconds = watchAll.reduce((acc: number, w: any) => acc + (w.progressSeconds || 0), 0);
  const totalWatchHours = Math.round((totalWatchSeconds / 3600) * 10) / 10;

  const devicesMap: Record<string, number> = {};
  const countriesMap: Record<string, number> = {};
  for (const ev of allEvents as any[]) {
    devicesMap[ev.device] = (devicesMap[ev.device] || 0) + 1;
    countriesMap[ev.country] = (countriesMap[ev.country] || 0) + 1;
  }

  const activeUsersToday = new Set((eventsToday as any[]).map((e) => e.userId).filter(Boolean)).size;

  const memberList = users.slice(0, 50).map((u: any) => {
    const sec = (u.watchHistory || []).reduce((acc: number, w: any) => acc + (w.progressSeconds || 0), 0);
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
      draftDonationPlatform: u.draftDonPlatform || 0,
      draftDonationCreator: u.draftDonCreator || 0,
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
      videos: users.filter((u: any) => u.hasVideos || u.isSubscribed).length,
      patterns: users.filter((u: any) => u.hasPatterns || u.isSubscribed).length,
      community: users.filter((u: any) => u.hasCommunity || u.isSubscribed).length,
      adFree: users.filter((u: any) => u.hasAdFree || u.isSubscribed).length,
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
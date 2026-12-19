import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSecret, getSessionFromCookies } from "@/lib/auth";

async function isAdminAuthorized(req: NextRequest): Promise<boolean> {
  const secret = req.headers.get("x-admin-secret");
  if (secret && secret === getAdminSecret()) return true;
  const session = await getSessionFromCookies();
  if (!session?.userId) return false;
  const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { role: true } });
  return user?.role === "ADMIN";
}

function buildPlanLabel(u: any): string {
  const opts: string[] = [];
  if (u.hasVideos || u.isSubscribed) opts.push("Videos");
  if (u.hasPatterns || u.isSubscribed) opts.push("Patrons");
  if (u.hasCommunity || u.isSubscribed) opts.push("Communaute");
  if (u.hasAdFree || u.isSubscribed) opts.push("Sans pub");
  if (opts.length === 4) return "Pass Complet (Tout inclus)";
  if (opts.length > 0) return opts.join(" + ");
  return "En attente";
}

export async function GET(req: NextRequest) {
  if (!(await isAdminAuthorized(req))) {
    return NextResponse.json({ error: "Acces refuse" }, { status: 403 });
  }

  const db = prisma as any;
  const now = new Date();
  const fiveMinAgo = new Date(now.getTime() - 5 * 60 * 1000);
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const startOfMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const startOfYear = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

  const [users, allEvents, watchAll, topVideos] = await Promise.all([
    db.user.findMany({
      orderBy: { createdAt: "desc" },
      include: { watchHistory: true },
    }),
    db.analyticsEvent.findMany({
      where: { createdAt: { gte: startOfYear } },
      orderBy: { createdAt: "desc" },
      take: 10000,
    }),
    db.watchHistory.findMany(),
    db.video.findMany({ orderBy: { viewsCount: "desc" }, take: 6, include: { series: true } }),
  ]);

  const countPeriod = (since: Date) => {
    const evs = (allEvents as any[]).filter((e) => new Date(e.createdAt) >= since);
    const uniqueUsers = new Set(evs.map((e) => e.userId).filter(Boolean)).size;
    return { visits: evs.length, uniqueUsers };
  };

  const onlineNow = new Set(
    (allEvents as any[]).filter((e) => new Date(e.createdAt) >= fiveMinAgo).map((e) => e.userId || e.device + e.country)
  ).size;

  const totalMembers = users.length;
  const activeSubscribers = users.filter((u: any) => u.isSubscribed || u.hasVideos || u.hasPatterns || u.hasCommunity || u.hasAdFree).length;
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

  const memberList = users.slice(0, 100).map((u: any) => {
    const sec = (u.watchHistory || []).reduce((acc: number, w: any) => acc + (w.progressSeconds || 0), 0);
    return {
      id: u.id,
      name: u.name || "Membre",
      email: u.email,
      role: u.role,
      isSubscribed: Boolean(u.isSubscribed),
      planLabel: buildPlanLabel(u),
      hasVideos: Boolean(u.hasVideos || u.isSubscribed),
      hasPatterns: Boolean(u.hasPatterns || u.isSubscribed),
      hasCommunity: Boolean(u.hasCommunity || u.isSubscribed),
      hasAdFree: Boolean(u.hasAdFree || u.isSubscribed),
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
      onlineNow,
      mrrEstimated: activeSubscribers * 12,
    },
    periods: {
      day: countPeriod(startOfDay),
      week: countPeriod(startOfWeek),
      month: countPeriod(startOfMonth),
      year: countPeriod(startOfYear),
    },
    perks: {
      videos: users.filter((u: any) => u.hasVideos || u.isSubscribed).length,
      patterns: users.filter((u: any) => u.hasPatterns || u.isSubscribed).length,
      community: users.filter((u: any) => u.hasCommunity || u.isSubscribed).length,
      adFree: users.filter((u: any) => u.hasAdFree || u.isSubscribed).length,
    },
    devices: Object.entries(devicesMap).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    countries: Object.entries(countriesMap).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 10),
    topVideos,
    members: memberList,
  });
}
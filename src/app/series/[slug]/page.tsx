import React, { Suspense } from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSessionFromCookies } from "@/lib/auth";
import { normalizeSeriesSlug } from "@/lib/series-slug";
import SeriesPlayerClient, { SeriesEpisode } from "@/components/SeriesPlayerClient";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ep?: string }>;
}

async function SeriesRouteContent({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { ep } = await searchParams;
  const targetSlug = normalizeSeriesSlug(slug);

  const db = prisma as any;
  const [rawVideos, session] = await Promise.all([
    db.video.findMany({
      orderBy: [{ episodeNumber: "asc" }, { createdAt: "asc" }],
      include: { patterns: true },
    }) as Promise<SeriesEpisode[]>,
    getSessionFromCookies().catch(() => null),
  ]);

  const anchor =
    (ep ? rawVideos.find((v) => v.id === ep) : undefined) ||
    rawVideos.find((v) => v.id === decodeURIComponent(slug)) ||
    rawVideos.find((v) => {
      const s = v.seriesTitle ? normalizeSeriesSlug(v.seriesTitle) : "";
      const t = v.title ? normalizeSeriesSlug(v.title) : "";
      return s === targetSlug || t === targetSlug;
    });

  if (!anchor) notFound();

  const anchorSeriesSlug = anchor.seriesTitle ? normalizeSeriesSlug(anchor.seriesTitle) : "";

  let episodes: SeriesEpisode[] = [];
  if (anchorSeriesSlug) {
    episodes = rawVideos.filter(
      (v) => v.seriesTitle && normalizeSeriesSlug(v.seriesTitle) === anchorSeriesSlug
    );
  }

  // Fallback si seriesTitle n'est pas renseigné sur les autres épisodes
  if (episodes.length <= 1 && targetSlug) {
    const prefix = targetSlug.split("-").slice(0, 4).join("-");
    const byPrefix = rawVideos.filter((v) => {
      const s = v.seriesTitle ? normalizeSeriesSlug(v.seriesTitle) : "";
      const t = v.title ? normalizeSeriesSlug(v.title) : "";
      return (
        (prefix.length >= 8 && (s.startsWith(prefix) || t.startsWith(prefix))) ||
        (anchor.category &&
          v.category === anchor.category &&
          anchor.level &&
          v.level === anchor.level &&
          v.thumbnailUrl &&
          v.thumbnailUrl === anchor.thumbnailUrl)
      );
    });
    if (byPrefix.length > episodes.length) {
      episodes = byPrefix;
    }
  }

  if (episodes.length === 0) episodes = [anchor];

  const seriesTitle = (
    anchor.seriesTitle ||
    episodes.find((v) => v.seriesTitle)?.seriesTitle ||
    anchor.title ||
    "Série"
  ).trim();

  const role = String((session as any)?.role || (session as any)?.plan || "").toLowerCase();
  const hasActiveSubscription = Boolean(
    session &&
      (role.includes("admin") ||
        role.includes("vip") ||
        role.includes("pro") ||
        role.includes("active") ||
        role.includes("patron"))
  );

  return (
    <SeriesPlayerClient
      seriesTitle={seriesTitle}
      episodes={episodes}
      initialEpisodeId={anchor.id}
      hasActiveSubscription={hasActiveSubscription}
    />
  );
}

export default function SeriesRoutePage({ params, searchParams }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0B0F] text-white flex items-center justify-center p-8 text-sm text-neutral-400">
          Chargement de la série...
        </div>
      }
    >
      <SeriesRouteContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
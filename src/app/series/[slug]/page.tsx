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

type SeriesVideoRow = SeriesEpisode & {
  seriesId?: string | null;
  series?: { id: string; title: string } | null;
};

async function SeriesRouteContent({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { ep } = await searchParams;
  const targetSlug = normalizeSeriesSlug(slug);

  const db = prisma as any;
  const [rawVideos, session] = await Promise.all([
    db.video.findMany({
      orderBy: [{ episodeNumber: "asc" }, { createdAt: "asc" }],
      include: { patterns: true, series: true },
    }) as Promise<SeriesVideoRow[]>,
    getSessionFromCookies().catch(() => null),
  ]);

  const getVideoSeriesTitle = (v: SeriesVideoRow) =>
    String(v?.series?.title || v?.seriesTitle || "").trim();

  const anchor =
    (ep ? rawVideos.find((v) => v.id === ep) : undefined) ||
    rawVideos.find((v) => v.id === decodeURIComponent(slug)) ||
    rawVideos.find((v) => {
      const s = getVideoSeriesTitle(v) ? normalizeSeriesSlug(getVideoSeriesTitle(v)) : "";
      const t = v.title ? normalizeSeriesSlug(v.title) : "";
      return s === targetSlug || t === targetSlug;
    });

  if (!anchor) notFound();

  const anchorSeriesId = anchor.seriesId || anchor.series?.id || null;
  const anchorSeriesTitle = getVideoSeriesTitle(anchor);
  const anchorSeriesSlug = anchorSeriesTitle ? normalizeSeriesSlug(anchorSeriesTitle) : "";

  let episodes: SeriesVideoRow[] = [];
  if (anchorSeriesId) {
    episodes = rawVideos.filter((v) => (v.seriesId || v.series?.id) === anchorSeriesId);
  } else if (anchorSeriesSlug) {
    episodes = rawVideos.filter((v) => {
      const s = getVideoSeriesTitle(v);
      return s && normalizeSeriesSlug(s) === anchorSeriesSlug;
    });
  }

  if (episodes.length === 0) episodes = [anchor];

  const seriesTitle = (
    anchorSeriesTitle ||
    episodes.map(getVideoSeriesTitle).find(Boolean) ||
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
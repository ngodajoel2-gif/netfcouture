"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, FileText, Lock, Play, Users } from "lucide-react";
import { formatSecondsToClock, resolveEpisodeDurationLabel } from "@/lib/duration";

export interface SeriesPattern {
  id: string;
  title: string;
  fileUrl: string;
}

export interface SeriesEpisode {
  id: string;
  title: string;
  description?: string | null;
  category?: string | null;
  level?: string | null;
  seriesTitle?: string | null;
  episodeNumber?: number | null;
  duration?: string | number | null;
  durationSec?: number | null;
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
  patterns?: SeriesPattern[];
}

interface Props {
  seriesTitle: string;
  episodes: SeriesEpisode[];
  initialEpisodeId?: string;
  hasActiveSubscription?: boolean;
}

export default function SeriesPlayerClient({
  seriesTitle,
  episodes,
  initialEpisodeId,
  hasActiveSubscription = false,
}: Props) {
  const [activeId, setActiveId] = useState<string>(
    initialEpisodeId || episodes[0]?.id || ""
  );
  const [activeTab, setActiveTab] = useState<"about" | "patterns" | "community">("about");
  const [liveDurations, setLiveDurations] = useState<Record<string, string>>({});
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const currentEpisode = useMemo(
    () => episodes.find((e) => e.id === activeId) || episodes[0],
    [episodes, activeId]
  );

  useEffect(() => {
    if (videoRef.current && currentEpisode?.videoUrl) {
      videoRef.current.load();
    }
  }, [currentEpisode?.id, currentEpisode?.videoUrl]);

  const handleLoadedMetadata = () => {
    if (!currentEpisode || !videoRef.current) return;
    const formatted = formatSecondsToClock(videoRef.current.duration);
    if (formatted) {
      setLiveDurations((prev) => ({ ...prev, [currentEpisode.id]: formatted }));
    }
  };

  useEffect(() => {
    let cancelled = false;
    const probes: HTMLVideoElement[] = [];

    for (const ep of episodes) {
      if (!ep.videoUrl) continue;
      if (!/\.(mp4|webm|ogg|m3u8)(\?|$)/i.test(ep.videoUrl)) continue;
      if (liveDurations[ep.id]) continue;

      const v = document.createElement("video");
      v.preload = "metadata";
      v.muted = true;
      v.src = ep.videoUrl;
      probes.push(v);

      v.onloadedmetadata = () => {
        if (cancelled) return;
        const formatted = formatSecondsToClock(v.duration);
        if (formatted) {
          setLiveDurations((prev) => (prev[ep.id] ? prev : { ...prev, [ep.id]: formatted }));
        }
      };
    }

    return () => {
      cancelled = true;
      for (const v of probes) {
        v.onloadedmetadata = null;
        v.src = "";
      }
    };
  }, [episodes]);

  const allPatterns = useMemo(() => {
    const map = new Map<string, SeriesPattern>();
    for (const ep of episodes) {
      for (const p of ep.patterns || []) {
        if (p?.fileUrl) map.set(p.fileUrl, p);
      }
    }
    return Array.from(map.values());
  }, [episodes]);

  const isDirectVideo =
    !!currentEpisode?.videoUrl &&
    /\.(mp4|webm|ogg|m3u8)(\?|$)/i.test(currentEpisode.videoUrl);

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0B0B0F]/95 px-6 py-4 backdrop-blur">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-200 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" /> Retour à l&apos;accueil
        </Link>
        <span className="text-xs uppercase tracking-wider text-[#E50914] font-semibold">
          {currentEpisode?.category || "FORMATION"} · {currentEpisode?.level || "DÉBUTANT"}
        </span>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 space-y-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{seriesTitle}</h1>
          {currentEpisode && (
            <p className="mt-1 text-sm text-neutral-400">
              Leçon active : {currentEpisode.title}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black flex items-center justify-center">
              {!hasActiveSubscription ? (
                <div className="px-6 text-center space-y-3 max-w-lg">
                  <p className="text-xs uppercase tracking-widest text-[#E50914] font-semibold flex items-center justify-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" /> Option vidéos &amp; formations requise
                  </p>
                  <h2 className="text-xl font-bold">
                    Abonnement actif requis pour visionner cette série
                  </h2>
                  <p className="text-sm text-neutral-400">
                    Activez l&apos;option Vidéos &amp; Formations sur votre formule pour débloquer la lecture.
                  </p>
                  <Link
                    href="/#abonnements"
                    className="inline-block rounded-lg bg-[#E50914] hover:bg-[#b80710] px-5 py-2.5 text-sm font-bold text-white transition"
                  >
                    Choisir / Mettre à jour ma formule
                  </Link>
                </div>
              ) : isDirectVideo && currentEpisode?.videoUrl ? (
                <video
                  ref={videoRef}
                  src={currentEpisode.videoUrl}
                  poster={currentEpisode.thumbnailUrl || undefined}
                  controls
                  onLoadedMetadata={handleLoadedMetadata}
                  className="h-full w-full object-contain bg-black"
                />
              ) : currentEpisode?.thumbnailUrl ? (
                <img
                  src={currentEpisode.thumbnailUrl}
                  alt={currentEpisode.title}
                  className="h-full w-full object-contain bg-black"
                />
              ) : null}
            </div>

            <div className="flex flex-wrap gap-6 border-b border-white/10 text-sm font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab("about")}
                className={`pb-3 border-b-2 transition cursor-pointer ${
                  activeTab === "about"
                    ? "border-[#E50914] text-white"
                    : "border-transparent text-neutral-400 hover:text-white"
                }`}
              >
                À propos
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("patterns")}
                className={`pb-3 border-b-2 transition cursor-pointer ${
                  activeTab === "patterns"
                    ? "border-[#E50914] text-white"
                    : "border-transparent text-neutral-400 hover:text-white"
                }`}
              >
                Patrons et Ressources ({allPatterns.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("community")}
                className={`pb-3 border-b-2 transition cursor-pointer ${
                  activeTab === "community"
                    ? "border-[#E50914] text-white"
                    : "border-transparent text-neutral-400 hover:text-white"
                }`}
              >
                Communauté
              </button>
            </div>

            {activeTab === "about" && (
              <div className="rounded-xl border border-white/10 bg-[#15151C] p-5 space-y-2">
                <h2 className="text-lg font-bold">À propos de la série</h2>
                <p className="text-sm text-neutral-300 whitespace-pre-line">
                  {currentEpisode?.description || "Aucune description disponible pour cette série."}
                </p>
              </div>
            )}

            {activeTab === "patterns" && (
              <div className="rounded-xl border border-white/10 bg-[#15151C] p-5 space-y-3">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#E50914]" /> Patrons et Ressources
                </h2>
                {allPatterns.length === 0 ? (
                  <p className="text-sm text-neutral-400">Aucun patron PDF lié pour le moment.</p>
                ) : (
                  <ul className="space-y-2">
                    {allPatterns.map((pat) => (
                      <li key={pat.id}>
                        <a
                          href={pat.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0E0E14] px-4 py-3 text-sm hover:border-[#E50914] transition"
                        >
                          <span>{pat.title || "Télécharger le patron"}</span>
                          <Download className="w-4 h-4 text-[#E50914]" />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === "community" && (
              <div className="rounded-xl border border-white/10 bg-[#15151C] p-5 space-y-3">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#E50914]" /> Communauté de la série
                </h2>
                <p className="text-sm text-neutral-400">
                  Partagez vos avancements et questions sur l&apos;espace communauté.
                </p>
                <Link
                  href="/#communaute"
                  className="inline-block rounded-lg border border-white/15 bg-[#0E0E14] px-4 py-2 text-sm font-semibold hover:border-[#E50914] transition"
                >
                  Ouvrir le fil communauté
                </Link>
              </div>
            )}
          </div>

          <aside className="space-y-4 h-fit">
            <div className="rounded-xl border border-white/10 bg-[#15151C] p-4 space-y-3">
              <div className="border-b border-white/10 pb-3">
                <h2 className="font-bold text-base">{episodes.length} Épisodes</h2>
                <p className="text-xs text-neutral-400">
                  Sélectionnez une leçon pour lancer la lecture
                </p>
              </div>
              <div className="max-h-[460px] overflow-y-auto divide-y divide-white/5">
                {episodes.map((ep, idx) => {
                  const isActive = ep.id === currentEpisode?.id;
                  const durationLabel =
                    liveDurations[ep.id] || resolveEpisodeDurationLabel(ep);
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => setActiveId(ep.id)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-3 text-left text-sm transition cursor-pointer ${
                        isActive
                          ? "bg-white/10 border-l-4 border-l-[#E50914] text-white"
                          : "text-neutral-300 hover:bg-white/5"
                      }`}
                    >
                      <span className="flex items-start gap-2.5 min-w-0">
                        <Play className="w-3.5 h-3.5 mt-1 shrink-0 text-[#E50914]" />
                        <span className="truncate">
                          {ep.episodeNumber || idx + 1}. {ep.title}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-neutral-400">
                        {durationLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#15151C] p-4 space-y-1.5">
              <p className="text-[11px] uppercase tracking-wider text-neutral-400 font-semibold">
                Détails de la formation
              </p>
              <p className="text-sm font-bold text-white">{seriesTitle}</p>
              <p className="text-xs text-neutral-400">
                {episodes.length} épisode(s) · {allPatterns.length} patron(s) / ressource(s)
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

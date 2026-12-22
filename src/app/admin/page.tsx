'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

type PeriodKey = 'day' | 'week' | 'month' | 'year';


async function uploadAdminImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/admin/upload-image", {
    method: "POST",
    credentials: "include",
    body: fd,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.url) {
    throw new Error(data?.error || "Echec de l'upload image.");
  }
  return data.url as string;
}

function formatSuppliesToLines(raw: unknown): string {
  if (!raw) return "";
  if (Array.isArray(raw)) {
    return raw
      .map((item: any) => {
        if (typeof item === "string") return item.trim();
        const name = String(item?.name || item?.title || item?.label || "").trim();
        const qty = item?.quantity ? String(item.quantity).trim() : "";
        return qty && !name.includes(qty) ? `${name} (${qty})` : name;
      })
      .filter(Boolean)
      .join("\n");
  }
  return String(raw)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n");
}

function parseSuppliesLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function AdminDashboard() {
  const [tab, setTab] = useState<'analytics' | 'content' | 'community'>('analytics');
  const [seriesSuppliesText, setSeriesSuppliesText] = useState("");
  const [videoSuppliesText, setVideoSuppliesText] = useState("");
  const [videoDescription, setVideoDescription] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editSuppliesText, setEditSuppliesText] = useState("");
  const [period, setPeriod] = useState<PeriodKey>('day');
  const [data, setData] = useState<any>(null);
  const [content, setContent] = useState<{ series: any[]; videos: any[] }>({ series: [], videos: [] });
  const [community, setCommunity] = useState<{ stats: any; posts: any[] }>({ stats: { totalPosts: 0, activeMembers: 0, totalViews: 0, totalLikes: 0, totalComments: 0 }, posts: [] });
  const [error, setError] = useState<string | null>(null);

  const [seriesForm, setSeriesForm] = useState({ title: '', description: '', category: 'Couture', coverImage: '', introVideo: '' });
  const [videoForm, setVideoForm] = useState({ title: '', description: '', category: 'Couture', thumbnailUrl: '', videoUrl: '', introVideoUrl: '', patternPdfUrl: '', level: 'Debutant', durationSec: 600, seriesId: '', episodeNumber: 1 });
  const [savingMsg, setSavingMsg] = useState<string | null>(null);
  const [editingSeries, setEditingSeries] = useState<any | null>(null);
  /* sync-edit-supplies-desc */
  useEffect(() => {
    if (!editingSeries) return;
    const v: any = editingSeries;
    setEditDescription(String(v.description || ""));
    setEditSuppliesText(formatSuppliesToLines(v.supplies));
  }, [editingSeries]);;
  const [editingVideo, setEditingVideo] = useState<any | null>(null);

  async function loadAll() {
    const res = await fetch('/api/admin/overview', { credentials: 'include' });
    if (!res.ok) {
      setError('Acces refuse. Connectez-vous avec un compte ADMIN.');
      return;
    }
    setData(await res.json());

    const cRes = await fetch('/api/admin/content', { credentials: 'include' });
    if (cRes.ok) setContent(await cRes.json());
    const comRes = await fetch('/api/admin/community', { credentials: 'include' });
    if (comRes.ok) setCommunity(await comRes.json());
  }

  useEffect(() => {
    loadAll();
    const timer = setInterval(loadAll, 30000);
    return () => clearInterval(timer);
  }, []);

  async function createSeries(e: React.FormEvent) {
    e.preventDefault();
    setSavingMsg('Creation de la serie...');
    try {
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...seriesForm, type: 'series' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSavingMsg('Erreur : ' + (data?.error || 'HTTP ' + res.status));
        return;
      }
      setSeriesForm({ title: '', description: '', category: 'Couture', coverImage: '', introVideo: '' });
      setSavingMsg('Serie ajoutee avec succes.');
      await loadAll();
    } catch (err) {
      setSavingMsg('Erreur reseau : ' + (err instanceof Error ? err.message : 'inconnue'));
    }
  }

  async function createVideo(e: React.FormEvent) {
    e.preventDefault();
    setSavingMsg('Publication de la video...');
    try {
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...videoForm, type: 'video' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSavingMsg('Erreur : ' + (data?.error || 'HTTP ' + res.status));
        return;
      }
      setVideoForm({ title: '', description: '', category: 'Formation', thumbnailUrl: '', videoUrl: '', introVideoUrl: '', patternPdfUrl: '', level: 'Debutant', durationSec: 600, seriesId: '', episodeNumber: 1 });
      setSavingMsg('Video publiee avec succes.');
      await loadAll();
    } catch (err) {
      setSavingMsg('Erreur reseau : ' + (err instanceof Error ? err.message : 'inconnue'));
    }
  }

  async function deleteCommunityPost(id: string) {
    await fetch('/api/admin/community?id=' + id, { method: 'DELETE', credentials: 'include' });
    loadAll();
  }

  async function saveSeriesEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSeries?.id) return;
    setSavingMsg("Mise a jour de la serie...");
    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...editingSeries, type: "series" ,
          supplies: parseSuppliesLines(editSuppliesText),
          description: editDescription
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSavingMsg("Erreur : " + (data?.error || "HTTP " + res.status));
        return;
      }
      setEditingSeries(null);
      setSavingMsg("Serie mise a jour (affiche et episodes synchronises).");
      await loadAll();
    } catch (err) {
      setSavingMsg("Erreur reseau : " + (err instanceof Error ? err.message : "inconnue"));
    }
  }

  async function saveVideoEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingVideo?.id) return;
    setSavingMsg("Mise a jour de la video...");
    try {
      const res = await fetch("/api/admin/content", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...editingVideo, type: "video" ,
          supplies: parseSuppliesLines(editSuppliesText),
          description: editDescription
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSavingMsg("Erreur : " + (data?.error || "HTTP " + res.status));
        return;
      }
      setEditingVideo(null);
      setSavingMsg("Video mise a jour.");
      await loadAll();
    } catch (err) {
      setSavingMsg("Erreur reseau : " + (err instanceof Error ? err.message : "inconnue"));
    }
  }

  async function deleteItem(type: 'series' | 'video', id: string) {
    await fetch(`/api/admin/content?type=${type}&id=${id}`, { method: 'DELETE' });
    loadAll();
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center gap-4">
        <p className="text-[#E50914] font-bold text-lg">{error}</p>
        <Link href="/" className="bg-[#E50914] hover:bg-[#b80710] px-6 py-2.5 rounded-md font-semibold transition">
          Retour a la plateforme
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <p className="text-neutral-400 animate-pulse">Chargement du Studio Netfcouture...</p>
      </div>
    );
  }

  const totalMembersSafe = Math.max(1, data.kpis.totalMembers);
  const activePeriodStats = data.periods?.[period] || { visits: 0, uniqueUsers: 0 };
  const periodLabels: Record<PeriodKey, string> = { day: 'Aujourd hui', week: '7 jours', month: '30 jours', year: '12 mois' };

  const perkItems = [
    { label: 'Videos & Formations', count: data.perks.videos, color: 'bg-[#E50914]' },
    { label: 'Patrons PDF', count: data.perks.patterns, color: 'bg-white' },
    { label: 'Communaute VIP', count: data.perks.community, color: 'bg-red-400' },
    { label: 'Sans Publicite', count: data.perks.adFree, color: 'bg-neutral-400' },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-black/90 backdrop-blur px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="text-2xl font-black tracking-tight text-[#E50914]">NETFCOUTURE</span>
          <span className="text-xs uppercase tracking-widest px-2.5 py-1 rounded bg-white/10 text-neutral-300 font-bold">Studio Admin</span>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {data.kpis.onlineNow} en ligne
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab('analytics')}
            className={`px-4 py-2 rounded-md text-sm font-bold transition ${tab === 'analytics' ? 'bg-[#E50914] text-white' : 'bg-white/10 text-neutral-300 hover:bg-white/20'}`}
          >
            Analytics & Membres
          </button>
          <button
            onClick={() => setTab('content')}
            className={`px-4 py-2 rounded-md text-sm font-bold transition ${tab === 'content' ? 'bg-[#E50914] text-white' : 'bg-white/10 text-neutral-300 hover:bg-white/20'}`}
          >
            Catalogue & Series
          </button>
          <button
            onClick={() => setTab('community')}
            className={`px-4 py-2 rounded-md text-sm font-bold transition ${tab === 'community' ? 'bg-[#E50914] text-white' : 'bg-white/10 text-neutral-300 hover:bg-white/20'}`}
          >
            Communaute
          </button>
          <Link href="/" className="border border-white/25 hover:border-white px-4 py-2 rounded-md text-sm font-semibold">
            Voir le site
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {tab === 'analytics' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold">Tableau de bord executif</h1>
                <p className="text-sm text-neutral-400">Suivi en temps reel des membres, plans actifs et audience.</p>
              </div>
              <div className="flex items-center gap-1 bg-[#141414] border border-white/10 rounded-lg p-1">
                {(['day', 'week', 'month', 'year'] as PeriodKey[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPeriod(p)}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition ${period === p ? 'bg-[#E50914] text-white' : 'text-neutral-400 hover:text-white'}`}
                  >
                    {periodLabels[p]}
                  </button>
                ))}
              </div>
            </div>

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs uppercase tracking-wider text-neutral-400">Membres inscrits</p>
                <p className="text-4xl font-black mt-2">{data.kpis.totalMembers}</p>
                <p className="text-xs text-neutral-400 mt-2">Abonnes actifs : <span className="text-white font-bold">{data.kpis.activeSubscribers}</span> ({data.kpis.conversionRate}%)</p>
              </div>
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs uppercase tracking-wider text-neutral-400">Connectes ({periodLabels[period]})</p>
                <p className="text-4xl font-black text-[#E50914] mt-2">{activePeriodStats.uniqueUsers}</p>
                <p className="text-xs text-neutral-400 mt-2">{activePeriodStats.visits} visites enregistrees</p>
              </div>
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs uppercase tracking-wider text-neutral-400">Heures de visionnage</p>
                <p className="text-4xl font-black mt-2">{data.kpis.totalWatchHours} h</p>
                <p className="text-xs text-neutral-400 mt-2">Depuis le lancement</p>
              </div>
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs uppercase tracking-wider text-neutral-400">MRR Estime</p>
                <p className="text-4xl font-black text-emerald-400 mt-2">{data.kpis.mrrEstimated} $</p>
                <p className="text-xs text-neutral-400 mt-2">Paniers brouillons : {data.kpis.savedDrafts}</p>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5 space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Repartition des membres par option</h2>
                {perkItems.map((item) => {
                  const pct = Math.round((item.count / totalMembersSafe) * 100);
                  return (
                    <div key={item.label} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{item.label}</span>
                        <span className="font-bold">{item.count} membre(s) · {pct}%</span>
                      </div>
                      <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                        <div className={`h-full ${item.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">Appareils</h2>
                  {data.devices.length === 0 ? <p className="text-sm text-neutral-500">En attente de visites...</p> : (
                    <ul className="space-y-2 text-sm">
                      {data.devices.map((d: any) => (
                        <li key={d.name} className="flex justify-between"><span>{d.name}</span><span className="font-bold text-[#E50914]">{d.count}</span></li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">Pays</h2>
                  {data.countries.length === 0 ? <p className="text-sm text-neutral-500">En attente de visites...</p> : (
                    <ul className="space-y-2 text-sm">
                      {data.countries.map((c: any) => (
                        <li key={c.name} className="flex justify-between"><span>{c.name}</span><span className="font-bold">{c.count}</span></li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-[#141414] border border-white/10 rounded-xl p-5 sm:col-span-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">Videos les plus regardees</h2>
                  {data.topVideos.length === 0 ? <p className="text-sm text-neutral-500">Aucune video publiee.</p> : (
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                      {data.topVideos.map((v: any) => (
                        <li key={v.id} className="flex justify-between bg-black/40 border border-white/10 rounded-lg px-3 py-2">
                          <span className="truncate pr-2">{v.title}</span>
                          <span className="font-bold text-[#E50914] shrink-0">{v.viewsCount} vues</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>

            <section className="bg-[#141414] border border-white/10 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Membres & Plan Exact Associe</h2>
                <span className="text-xs text-neutral-500">{data.members.length} compte(s)</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-black/50 text-xs uppercase text-neutral-400">
                    <tr>
                      <th className="px-5 py-3">Membre</th>
                      <th className="px-5 py-3">Plan exact</th>
                      <th className="px-5 py-3">Heures vues</th>
                      <th className="px-5 py-3">Dons (Brouillon)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {data.members.map((m: any) => (
                      <tr key={m.id} className="hover:bg-white/5 transition">
                        <td className="px-5 py-3">
                          <p className="font-semibold">{m.name}</p>
                          <p className="text-xs text-neutral-400">{m.email}</p>
                        </td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${m.planLabel === 'En attente' ? 'bg-white/10 text-neutral-300' : 'bg-[#E50914]/20 text-[#E50914] border border-[#E50914]/40'}`}>
                            {m.planLabel}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-semibold">{m.watchHours} h</td>
                        <td className="px-5 py-3 text-neutral-300">Plat: {m.draftDonationPlatform} $ · Creat: {m.draftDonationCreator} $</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
                ) : tab === 'community' ? (
          <div className="space-y-6">
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs uppercase text-neutral-400">Posts publies</p>
                <p className="text-3xl font-black mt-1">{community.stats.totalPosts}</p>
              </div>
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs uppercase text-neutral-400">Membres actifs</p>
                <p className="text-3xl font-black text-emerald-400 mt-1">{community.stats.activeMembers}</p>
              </div>
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs uppercase text-neutral-400">Total Vues</p>
                <p className="text-3xl font-black mt-1">{community.stats.totalViews}</p>
              </div>
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs uppercase text-neutral-400">Total Likes</p>
                <p className="text-3xl font-black text-[#E50914] mt-1">{community.stats.totalLikes}</p>
              </div>
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs uppercase text-neutral-400">Commentaires</p>
                <p className="text-3xl font-black mt-1">{community.stats.totalComments}</p>
              </div>
            </section>

            <section className="bg-[#141414] border border-white/10 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Moderation & Top Publications</h2>
                <span className="text-xs text-neutral-500">Triees par succes (Likes / Vues)</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-black/50 text-xs uppercase text-neutral-400">
                    <tr>
                      <th className="px-5 py-3">Creation</th>
                      <th className="px-5 py-3">Auteur</th>
                      <th className="px-5 py-3">Vues</th>
                      <th className="px-5 py-3">Likes</th>
                      <th className="px-5 py-3">Commentaires</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {community.posts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-5 py-6 text-center text-neutral-500">
                          Aucune creation publiee pour le moment.
                        </td>
                      </tr>
                    ) : (
                      community.posts.map((p: any) => (
                        <tr key={p.id} className="hover:bg-white/5 transition">
                          <td className="px-5 py-3 flex items-center gap-3">
                            <img src={p.imageUrl} alt={p.title} className="w-12 h-12 rounded object-cover border border-white/10" />
                            <div>
                              <p className="font-semibold">{p.title}</p>
                              {p.fabricUsed && <p className="text-xs text-neutral-400">Tissu : {p.fabricUsed}</p>}
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <p className="font-medium">{p.authorName}</p>
                            <p className="text-xs text-neutral-400">{p.authorEmail}</p>
                          </td>
                          <td className="px-5 py-3 font-semibold">{p.viewsCount}</td>
                          <td className="px-5 py-3 font-bold text-[#E50914]">{p.likesCount}</td>
                          <td className="px-5 py-3 font-semibold">{p.commentsCount}</td>
                          <td className="px-5 py-3 text-right">
                            <button
                              onClick={() => deleteCommunityPost(p.id)}
                              className="bg-[#E50914]/20 hover:bg-[#E50914] text-[#E50914] hover:text-white border border-[#E50914]/40 px-3 py-1.5 rounded-md text-xs font-bold transition"
                            >
                              Supprimer
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-6">
            {savingMsg && <p className="bg-[#E50914]/20 border border-[#E50914] text-white px-4 py-2 rounded-md text-sm">{savingMsg}</p>}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={createSeries} className="bg-[#141414] border border-white/10 rounded-xl p-5 space-y-3">
                <h2 className="font-bold text-lg">Nouvelle Serie / Formation</h2>
                <input required placeholder="Titre de la serie" value={seriesForm.title} onChange={(e) => setSeriesForm({ ...seriesForm, title: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input placeholder="Categorie" value={seriesForm.category} onChange={(e) => setSeriesForm({ ...seriesForm, category: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input placeholder="URL image principale" value={seriesForm.coverImage} onChange={(e) => setSeriesForm({ ...seriesForm, coverImage: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <label className="mt-2 inline-flex items-center gap-2 text-xs text-neutral-300 bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-md cursor-pointer">
                  <span>Uploader une image de serie</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      try {
                        setSavingMsg("Upload de l'image de serie...");
                        const url = await uploadAdminImage(f);
                        setSeriesForm((prev) => ({ ...prev, coverImage: url }));
                        setSavingMsg("Image de serie uploadee.");
                      } catch (err) {
                        setSavingMsg("Erreur : " + (err instanceof Error ? err.message : "upload image."));
                      }
                    }}
                  />
                </label>
                <input placeholder="URL video d intro" value={seriesForm.introVideo} onChange={(e) => setSeriesForm({ ...seriesForm, introVideo: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <textarea placeholder="Description" value={seriesForm.description} onChange={(e) => setSeriesForm({ ...seriesForm, description: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <textarea
                  rows={3}
                  value={seriesSuppliesText}
                  onChange={(e) => setSeriesSuppliesText(e.target.value)}
                  placeholder="Fournitures et métrage (1 élément par ligne, ex: 2m coton, fil assorti, zip 20cm)"
                  className="w-full rounded-lg bg-black/40 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                />
                <button className="bg-[#E50914] hover:bg-[#b80710] px-4 py-2 rounded-md font-bold text-sm">Creer la serie</button>
              </form>

              <form onSubmit={createVideo} className="bg-[#141414] border border-white/10 rounded-xl p-5 space-y-3">
                <h2 className="font-bold text-lg">Publier une Video / Episode</h2>
                <input required placeholder="Titre de la video" value={videoForm.title} onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input required placeholder="URL video (MP4 / CDN, Stream UID ou .m3u8)" value={videoForm.videoUrl} onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input placeholder="URL miniature" value={videoForm.thumbnailUrl} onChange={(e) => setVideoForm({ ...videoForm, thumbnailUrl: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <label className="mt-2 inline-flex items-center gap-2 text-xs text-neutral-300 bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-md cursor-pointer">
                  <span>Uploader une miniature (JPG/PNG/WEBP)</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      try {
                        setSavingMsg("Upload de la miniature...");
                        const url = await uploadAdminImage(f);
                        setVideoForm((prev) => ({ ...prev, thumbnailUrl: url }));
                        setSavingMsg("Miniature uploadee.");
                      } catch (err) {
                        setSavingMsg("Erreur : " + (err instanceof Error ? err.message : "upload miniature."));
                      }
                    }}
                  />
                </label>
                {videoForm.thumbnailUrl && (
                  <div className="mt-2 rounded-lg overflow-hidden border border-white/10 bg-black aspect-video max-h-40">
                    <img src={videoForm.thumbnailUrl} alt="Apercu vignette / banniere video" className="w-full h-full object-cover" />
                  </div>
                )}
                <input placeholder="URL patron PDF" value={videoForm.patternPdfUrl} onChange={(e) => setVideoForm({ ...videoForm, patternPdfUrl: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <select value={videoForm.seriesId} onChange={(e) => setVideoForm({ ...videoForm, seriesId: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm">
                  <option value="">Video unique (hors serie)</option>
                  {content.series.map((s) => (
                    <option key={s.id} value={s.id}>Serie : {s.title}</option>
                  ))}
                </select>
                <textarea
                  rows={3}
                  value={videoDescription}
                  onChange={(e) => setVideoDescription(e.target.value)}
                  placeholder="Description de la vidéo / épisode (optionnel, sinon description par défaut)"
                  className="w-full rounded-lg bg-black/40 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                />
                <textarea
                  rows={3}
                  value={videoSuppliesText}
                  onChange={(e) => setVideoSuppliesText(e.target.value)}
                  placeholder="Fournitures et métrage de cet épisode (1 élément par ligne)"
                  className="w-full rounded-lg bg-black/40 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                />
                <button className="bg-[#E50914] hover:bg-[#b80710] px-4 py-2 rounded-md font-bold text-sm">Publier la video</button>
              </form>
            </div>

            <div className="bg-[#141414] border border-white/10 rounded-xl p-5 space-y-2">
              <h2 className="font-bold text-sm uppercase tracking-wider text-neutral-400">Videos en ligne ({content.videos.length})</h2>
              {content.videos.map((v) => (
                <div key={v.id} className="flex items-center justify-between bg-black/40 border border-white/10 rounded-md px-4 py-2 text-sm">
                  <div>
                    <span className="font-semibold">{v.title}</span>
                    <span className="ml-2 text-xs text-neutral-400">{v.series ? `Serie: ${v.series.title}` : 'Unique'}</span>
                    {v.patternPdfUrl && <span className="ml-2 text-xs text-[#E50914]">+ Patron PDF</span>}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingVideo({
                            id: v.id,
                            title: v.title || "",
                            description: v.description || "",
                            category: v.category || "Couture",
                            level: v.level || "Debutant",
                            thumbnailUrl: v.thumbnailUrl || v.thumbnail || "",
                            videoUrl: v.videoUrl || "",
                            introVideoUrl: v.introVideoUrl || "",
                            patternPdfUrl: v.patternPdfUrl || "",
                            durationSec: v.durationSec ?? 600,
                            seriesId: v.seriesId || "",
                            episodeNumber: v.episodeNumber ?? 1,
                          })}
                          className="text-xs text-amber-300 hover:text-amber-200 underline cursor-pointer"
                        >
                          Modifier
                        </button>
                        <button onClick={() => deleteItem('video', v.id)} className="text-xs text-neutral-400 hover:text-[#E50914]">Supprimer</button>
                      </div>
                </div>
              ))}
            </div>
<div className="bg-[#141414] border border-white/10 rounded-xl p-5 space-y-3">
              <h3 className="font-bold text-sm uppercase tracking-wider text-neutral-300">
                SERIES EN LIGNE ({content.series?.length || 0})
              </h3>
              <div className="space-y-2">
                {(content.series || []).map((sr: any) => (
                  <div key={sr.id} className="flex flex-wrap items-center justify-between gap-3 bg-black/50 border border-white/10 rounded-lg px-4 py-3">
                    <div>
                      <p className="font-semibold text-sm text-white">{sr.title}</p>
                      <p className="text-xs text-neutral-400">
                        {sr.category || "Couture"} · {sr._count?.videos ?? 0} episode(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setEditingSeries({
                          id: sr.id,
                          title: sr.title || "",
                          description: sr.description || "",
                          category: sr.category || "Couture",
                          coverImage: sr.coverImage || "",
                          introVideo: sr.introVideo || "",
                          isFeatured: Boolean(sr.isFeatured),
                        })}
                        className="text-xs text-amber-300 hover:text-amber-200 underline cursor-pointer"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItem("series", sr.id)}
                        className="text-xs text-red-400 hover:text-red-300 underline cursor-pointer"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {editingSeries && (
              <form onSubmit={saveSeriesEdit} className="bg-[#18181b] border border-amber-400/40 rounded-xl p-5 space-y-3">
                <h3 className="font-bold text-base text-amber-300">Modifier la serie : {editingSeries.title}</h3>
                <input required placeholder="Titre" value={editingSeries.title} onChange={(e) => setEditingSeries({ ...editingSeries, title: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input placeholder="Categorie" value={editingSeries.category} onChange={(e) => setEditingSeries({ ...editingSeries, category: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input placeholder="URL image principale" value={editingSeries.coverImage} onChange={(e) => setEditingSeries({ ...editingSeries, coverImage: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <label className="inline-flex items-center gap-2 text-xs text-neutral-300 bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-md cursor-pointer">
                  <span>Uploader une nouvelle image de serie</span>
                  <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      setSavingMsg("Upload image serie...");
                      const url = await uploadAdminImage(f);
                      setEditingSeries((prev: any) => ({ ...prev, coverImage: url }));
                      setSavingMsg("Image serie uploadee.");
                    } catch (err) {
                      setSavingMsg("Erreur : " + (err instanceof Error ? err.message : "upload"));
                    }
                  }} />
                </label>
                <input placeholder="URL video d'intro / UID" value={editingSeries.introVideo} onChange={(e) => setEditingSeries({ ...editingSeries, introVideo: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <textarea placeholder="Description" value={editingSeries.description} onChange={(e) => setEditingSeries({ ...editingSeries, description: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" rows={3} />
                <div className="flex gap-3">
                  <button type="submit" className="bg-[#E50914] hover:bg-[#b80710] px-4 py-2 rounded-md text-sm font-semibold cursor-pointer">Enregistrer la serie</button>
                  <button type="button" onClick={() => setEditingSeries(null)} className="bg-white/10 hover:bg-white/15 px-4 py-2 rounded-md text-sm cursor-pointer">Annuler</button>
                </div>
              </form>
            )}

            {editingVideo && (
              <form onSubmit={saveVideoEdit} className="bg-[#18181b] border border-amber-400/40 rounded-xl p-5 space-y-3">
                <h3 className="font-bold text-base text-amber-300">Modifier la video : {editingVideo.title}</h3>
                <input required placeholder="Titre" value={editingVideo.title} onChange={(e) => setEditingVideo({ ...editingVideo, title: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input required placeholder="URL video / Stream UID" value={editingVideo.videoUrl} onChange={(e) => setEditingVideo({ ...editingVideo, videoUrl: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input placeholder="URL miniature" value={editingVideo.thumbnailUrl} onChange={(e) => setEditingVideo({ ...editingVideo, thumbnailUrl: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <label className="inline-flex items-center gap-2 text-xs text-neutral-300 bg-white/10 hover:bg-white/15 px-3 py-1.5 rounded-md cursor-pointer">
                  <span>Uploader une nouvelle miniature</span>
                  <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      setSavingMsg("Upload miniature...");
                      const url = await uploadAdminImage(f);
                      setEditingVideo((prev: any) => ({ ...prev, thumbnailUrl: url }));
                      setSavingMsg("Miniature uploadee.");
                    } catch (err) {
                      setSavingMsg("Erreur : " + (err instanceof Error ? err.message : "upload"));
                    }
                  }} />
                </label>
                <input placeholder="Lien Google Drive patron PDF" value={editingVideo.patternPdfUrl} onChange={(e) => setEditingVideo({ ...editingVideo, patternPdfUrl: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input placeholder="Categorie" value={editingVideo.category} onChange={(e) => setEditingVideo({ ...editingVideo, category: e.target.value })} className="bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                  <input placeholder="Niveau" value={editingVideo.level} onChange={(e) => setEditingVideo({ ...editingVideo, level: e.target.value })} className="bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                  <input type="number" min={1} placeholder="N° episode" value={editingVideo.episodeNumber} onChange={(e) => setEditingVideo({ ...editingVideo, episodeNumber: Number(e.target.value) })} className="bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                </div>
                <select value={editingVideo.seriesId} onChange={(e) => setEditingVideo({ ...editingVideo, seriesId: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm">
                  <option value="">Video unique (hors serie)</option>
                  {(content.series || []).map((sr: any) => (
                    <option key={sr.id} value={sr.id}>Serie : {sr.title}</option>
                  ))}
                </select>
                <textarea placeholder="Description" value={editingVideo.description} onChange={(e) => setEditingVideo({ ...editingVideo, description: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" rows={3} />
                <div className="flex gap-3">
                  <textarea
                  rows={3}
                  value={editSuppliesText}
                  onChange={(e) => setEditSuppliesText(e.target.value)}
                  placeholder="Fournitures et métrage de cette vidéo (1 élément par ligne, ex: 2m coton, zip 20cm)"
                  className="w-full rounded-lg bg-black/40 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                />
                <button type="submit" className="bg-[#E50914] hover:bg-[#b80710] px-4 py-2 rounded-md text-sm font-semibold cursor-pointer">Enregistrer la video</button>
                  <button type="button" onClick={() => setEditingVideo(null)} className="bg-white/10 hover:bg-white/15 px-4 py-2 rounded-md text-sm cursor-pointer">Annuler</button>
                </div>
              </form>
            )}

          </div>
        )}
      </main>
    </div>
  );
}

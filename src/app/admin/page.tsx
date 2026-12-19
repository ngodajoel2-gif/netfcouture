'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function AdminDashboard() {
  const [tab, setTab] = useState<'analytics' | 'content'>('analytics');
  const [data, setData] = useState<any>(null);
  const [content, setContent] = useState<{ series: any[]; videos: any[] }>({ series: [], videos: [] });
  const [error, setError] = useState<string | null>(null);

  const [seriesForm, setSeriesForm] = useState({ title: '', description: '', category: 'Couture', coverImage: '', introVideo: '' });
  const [videoForm, setVideoForm] = useState({ title: '', description: '', category: 'Couture', thumbnailUrl: '', videoUrl: '', introVideoUrl: '', patternPdfUrl: '', durationSec: 600, seriesId: '', episodeNumber: 1 });
  const [savingMsg, setSavingMsg] = useState<string | null>(null);

  async function loadAll() {
    const res = await fetch('/api/admin/overview', { credentials: 'include' });
    if (!res.ok) {
      setError('Acces refuse');
      return;
    }
    setData(await res.json());

    const cRes = await fetch('/api/admin/content', { credentials: 'include' });
    if (cRes.ok) setContent(await cRes.json());
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function createSeries(e: React.FormEvent) {
    e.preventDefault();
    setSavingMsg('Creation de la serie...');
    const res = await fetch('/api/admin/content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...seriesForm, type: 'series' }),
    });
    if (res.ok) {
      setSeriesForm({ title: '', description: '', category: 'Couture', coverImage: '', introVideo: '' });
      setSavingMsg('Serie ajoutee avec succes.');
      loadAll();
    }
  }

  async function createVideo(e: React.FormEvent) {
    e.preventDefault();
    setSavingMsg('Publication de la video...');
    const res = await fetch('/api/admin/content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...videoForm, type: 'video' }),
    });
    if (res.ok) {
      setVideoForm({ title: '', description: '', category: 'Couture', thumbnailUrl: '', videoUrl: '', introVideoUrl: '', patternPdfUrl: '', durationSec: 600, seriesId: '', episodeNumber: 1 });
      setSavingMsg('Video publiee avec succes.');
      loadAll();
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
        <Link href="/" className="bg-[#E50914] hover:bg-[#b80710] px-5 py-2.5 rounded-md font-semibold transition">
          Retour a la plateforme
        </Link>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <p className="text-neutral-400">Chargement du studio Netflix de la Couture...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <header className="border-b border-white/10 px-6 py-4 flex flex-wrap items-center justify-between gap-4 bg-[#111]">
        <div>
          <p className="text-xs font-extrabold tracking-widest text-[#E50914] uppercase">NETFCOUTURE STUDIO ADMIN</p>
          <h1 className="text-2xl font-bold">Pilotage, Audience & Catalogue</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setTab('analytics')}
            className={`px-4 py-2 rounded-md text-sm font-semibold transition ${tab === 'analytics' ? 'bg-[#E50914] text-white' : 'bg-white/10 text-neutral-300 hover:bg-white/20'}`}
          >
            Analytics & Membres
          </button>
          <button
            onClick={() => setTab('content')}
            className={`px-4 py-2 rounded-md text-sm font-semibold transition ${tab === 'content' ? 'bg-[#E50914] text-white' : 'bg-white/10 text-neutral-300 hover:bg-white/20'}`}
          >
            Catalogue & Series
          </button>
          <Link href="/" className="border border-white/20 hover:border-white px-4 py-2 rounded-md text-sm font-semibold">
            Voir le site
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        {tab === 'analytics' ? (
          <>
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs text-neutral-400">Membres inscrits</p>
                <p className="text-3xl font-black mt-1">{data.kpis.totalMembers}</p>
                <p className="text-xs text-neutral-500 mt-1">Actifs aujourd hui : {data.kpis.activeUsersToday}</p>
              </div>
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs text-neutral-400">Abonnes actifs</p>
                <p className="text-3xl font-black text-[#E50914] mt-1">{data.kpis.activeSubscribers}</p>
                <p className="text-xs text-neutral-500 mt-1">Conversion : {data.kpis.conversionRate}%</p>
              </div>
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs text-neutral-400">Heures de visionnage (total)</p>
                <p className="text-3xl font-black text-white mt-1">{data.kpis.totalWatchHours} h</p>
                <p className="text-xs text-neutral-500 mt-1">Visites du jour : {data.kpis.visitsToday}</p>
              </div>
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <p className="text-xs text-neutral-400">Paniers sauvegardes</p>
                <p className="text-3xl font-black mt-1">{data.kpis.savedDrafts}</p>
                <p className="text-xs text-neutral-500 mt-1">MRR estime : {data.kpis.mrrEstimated} $</p>
              </div>
            </section>

            <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">Appareils utilises</h2>
                {data.devices.length === 0 ? <p className="text-sm text-neutral-500">En attente de visites...</p> : (
                  <ul className="space-y-2 text-sm">
                    {data.devices.map((d: any) => (
                      <li key={d.name} className="flex justify-between"><span>{d.name}</span><span className="font-bold text-[#E50914]">{d.count}</span></li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">Pays des visiteurs</h2>
                {data.countries.length === 0 ? <p className="text-sm text-neutral-500">En attente de donnees geo...</p> : (
                  <ul className="space-y-2 text-sm">
                    {data.countries.map((c: any) => (
                      <li key={c.name} className="flex justify-between"><span>{c.name}</span><span className="font-bold">{c.count}</span></li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-3">Videos les plus regardees</h2>
                {data.topVideos.length === 0 ? <p className="text-sm text-neutral-500">Aucune video dans la base.</p> : (
                  <ul className="space-y-2 text-sm">
                    {data.topVideos.map((v: any) => (
                      <li key={v.id} className="flex justify-between gap-2">
                        <span className="truncate">{v.title}</span>
                        <span className="font-bold text-[#E50914] shrink-0">{v.viewsCount} vues</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className="bg-[#141414] border border-white/10 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-white/10">
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Membres, Visionnage & Brouillons</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-black/40 text-xs uppercase text-neutral-400">
                    <tr>
                      <th className="px-5 py-3">Membre</th>
                      <th className="px-5 py-3">Statut</th>
                      <th className="px-5 py-3">Heures vues</th>
                      <th className="px-5 py-3">Dons (Brouillon)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {data.members.map((m: any) => (
                      <tr key={m.id}>
                        <td className="px-5 py-3">
                          <p className="font-semibold">{m.name}</p>
                          <p className="text-xs text-neutral-400">{m.email}</p>
                        </td>
                        <td className="px-5 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${m.isSubscribed ? 'bg-green-500/20 text-green-400' : 'bg-[#E50914]/20 text-[#E50914]'}`}>
                            {m.isSubscribed ? 'Actif' : 'En attente'}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-semibold">{m.watchHours} h</td>
                        <td className="px-5 py-3 text-neutral-300">Plat: {m.draftDonationPlatform} · Creat: {m.draftDonationCreator}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : (
          <div className="space-y-6">
            {savingMsg && <p className="bg-[#E50914]/20 border border-[#E50914] text-white px-4 py-2 rounded-md text-sm">{savingMsg}</p>}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={createSeries} className="bg-[#141414] border border-white/10 rounded-xl p-5 space-y-3">
                <h2 className="font-bold text-lg">Nouvelle Serie / Formation</h2>
                <input required placeholder="Titre de la serie" value={seriesForm.title} onChange={(e) => setSeriesForm({ ...seriesForm, title: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input placeholder="Categorie (Couture, Broderie, Patronage...)" value={seriesForm.category} onChange={(e) => setSeriesForm({ ...seriesForm, category: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input placeholder="URL image principale (cover)" value={seriesForm.coverImage} onChange={(e) => setSeriesForm({ ...seriesForm, coverImage: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input placeholder="URL video d intro (optionnel)" value={seriesForm.introVideo} onChange={(e) => setSeriesForm({ ...seriesForm, introVideo: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <textarea placeholder="Description" value={seriesForm.description} onChange={(e) => setSeriesForm({ ...seriesForm, description: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <button className="bg-[#E50914] hover:bg-[#b80710] px-4 py-2 rounded-md font-bold text-sm">Creer la serie</button>
              </form>

              <form onSubmit={createVideo} className="bg-[#141414] border border-white/10 rounded-xl p-5 space-y-3">
                <h2 className="font-bold text-lg">Publier une Video / Episode</h2>
                <input required placeholder="Titre de la video" value={videoForm.title} onChange={(e) => setVideoForm({ ...videoForm, title: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input required placeholder="URL de la video (MP4 / CDN)" value={videoForm.videoUrl} onChange={(e) => setVideoForm({ ...videoForm, videoUrl: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input placeholder="URL miniature principale" value={videoForm.thumbnailUrl} onChange={(e) => setVideoForm({ ...videoForm, thumbnailUrl: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <input placeholder="URL patron PDF associe" value={videoForm.patternPdfUrl} onChange={(e) => setVideoForm({ ...videoForm, patternPdfUrl: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm" />
                <select value={videoForm.seriesId} onChange={(e) => setVideoForm({ ...videoForm, seriesId: e.target.value })} className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm">
                  <option value="">Video unique (hors serie)</option>
                  {content.series.map((s) => (
                    <option key={s.id} value={s.id}>Serie : {s.title}</option>
                  ))}
                </select>
                <button className="bg-[#E50914] hover:bg-[#b80710] px-4 py-2 rounded-md font-bold text-sm">Publier la video</button>
              </form>
            </div>

            <div className="bg-[#141414] border border-white/10 rounded-xl p-5">
              <h2 className="font-bold text-sm uppercase tracking-wider text-neutral-400 mb-3">Series & Videos en ligne ({content.videos.length})</h2>
              <div className="space-y-2">
                {content.videos.map((v) => (
                  <div key={v.id} className="flex items-center justify-between bg-black/40 border border-white/10 rounded-md px-4 py-2 text-sm">
                    <div>
                      <span className="font-semibold">{v.title}</span>
                      <span className="ml-2 text-xs text-neutral-400">{v.series ? `Serie: ${v.series.title}` : 'Unique'}</span>
                      {v.patternPdfUrl && <span className="ml-2 text-xs text-[#E50914]">+ Patron PDF</span>}
                    </div>
                    <button onClick={() => deleteItem('video', v.id)} className="text-xs text-neutral-400 hover:text-[#E50914]">Supprimer</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
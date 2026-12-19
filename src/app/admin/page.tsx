'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

type AdminStats = {
  totalUsers: number;
  activeMembers: number;
  conversionRate: number;
  estimatedMRR: number;
  pendingDrafts: number;
  breakdown: {
    videos: number;
    patterns: number;
    community: number;
    adFree: number;
  };
};

type AdminUser = {
  id: string;
  name: string | null;
  email: string;
  isActive: boolean;
  hasVideos: boolean;
  hasPatterns: boolean;
  hasCommunity: boolean;
  hasAdFree: boolean;
  draftPatterns: boolean;
  draftCommunity: boolean;
  draftAdFree: boolean;
  draftDonPlatform: number;
  draftDonCreator: number;
  createdAt: string;
};

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/overview', { credentials: 'include' })
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data?.error || 'Erreur de chargement');
        setStats(data.stats);
        setUsers(data.users || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">
        <p className="text-white/60">Chargement du tableau de bord admin…</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center p-6 text-center">
        <p className="text-red-400 font-semibold mb-4">{error || 'Accès non autorisé'}</p>
        <Link href="/" className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-black">
          Retour à la plateforme
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      <header className="border-b border-white/10 bg-[#0e0e14]/90 backdrop-blur px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-amber-400 font-semibold">NETFCOUTURE Admin</p>
            <h1 className="text-xl font-bold">Pilotage & Statistiques</h1>
          </div>
          <Link href="/" className="rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-semibold">
            ← Voir le site
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-6 space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#0e0e14] p-5">
            <p className="text-xs text-white/50">Membres inscrits</p>
            <p className="mt-2 text-3xl font-bold">{stats.totalUsers}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0e0e14] p-5">
            <p className="text-xs text-white/50">Abonnés actifs</p>
            <p className="mt-2 text-3xl font-bold text-amber-400">{stats.activeMembers}</p>
            <p className="mt-1 text-xs text-white/50">Conversion : {stats.conversionRate}%</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0e0e14] p-5">
            <p className="text-xs text-white/50">MRR estimé (avant promo)</p>
            <p className="mt-2 text-3xl font-bold text-emerald-400">{stats.estimatedMRR} $</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0e0e14] p-5">
            <p className="text-xs text-white/50">Paniers sauvegardés</p>
            <p className="mt-2 text-3xl font-bold">{stats.pendingDrafts}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0e0e14] p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white/70 mb-4">
            Répartition des avantages actifs
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-xl bg-white/5 p-4">
              <p className="text-xs text-white/50">Vidéos & Formations</p>
              <p className="text-2xl font-bold mt-1">{stats.breakdown.videos}</p>
            </div>
            <div className="rounded-xl bg-white/5 p-4">
              <p className="text-xs text-white/50">Patrons PDF</p>
              <p className="text-2xl font-bold mt-1">{stats.breakdown.patterns}</p>
            </div>
            <div className="rounded-xl bg-white/5 p-4">
              <p className="text-xs text-white/50">Communauté</p>
              <p className="text-2xl font-bold mt-1">{stats.breakdown.community}</p>
            </div>
            <div className="rounded-xl bg-white/5 p-4">
              <p className="text-xs text-white/50">Sans publicité</p>
              <p className="text-2xl font-bold mt-1">{stats.breakdown.adFree}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0e0e14] overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white/70">
              Derniers membres & brouillons
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/5 text-xs uppercase text-white/50">
                <tr>
                  <th className="px-6 py-3">Membre</th>
                  <th className="px-6 py-3">Statut</th>
                  <th className="px-6 py-3">Avantages actifs</th>
                  <th className="px-6 py-3">Dons (brouillon)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map((u) => {
                  const active = [
                    u.hasVideos && 'Vidéos',
                    u.hasPatterns && 'Patrons',
                    u.hasCommunity && 'Communauté',
                    u.hasAdFree && 'Sans pub',
                  ].filter(Boolean);
                  return (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-3">
                        <p className="font-medium text-white">{u.name || 'Sans nom'}</p>
                        <p className="text-xs text-white/50">{u.email}</p>
                      </td>
                      <td className="px-6 py-3">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            u.isActive
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {u.isActive ? 'Actif' : 'En attente'}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-xs text-white/80">
                        {active.length > 0 ? active.join(', ') : '—'}
                      </td>
                      <td className="px-6 py-3 text-xs text-white/60">
                        Plat: {u.draftDonPlatform} · Créat: {u.draftDonCreator}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

'use client';

import React from 'react';

export type MemberEntitlements = {
  email: string;
  isActive?: boolean;
  hasVideos?: boolean;
  hasPatterns?: boolean;
  hasCommunity?: boolean;
  hasAdFree?: boolean;
};

type Props = {
  member: MemberEntitlements;
  onAddOption: (option: 'patterns' | 'community' | 'adFree') => void;
  onOpenConfigurator: () => void;
};

export function FloatingPlanBar({ member, onAddOption, onOpenConfigurator }: Props) {
  const activeLabels: string[] = [];
  if (member.hasVideos) activeLabels.push('Vidéos');
  if (member.hasPatterns) activeLabels.push('Patrons');
  if (member.hasCommunity) activeLabels.push('Communauté');
  if (member.hasAdFree) activeLabels.push('Sans pub');

  const missing: { key: 'patterns' | 'community' | 'adFree'; label: string; price: string }[] = [];
  if (!member.hasPatterns) missing.push({ key: 'patterns', label: '+ Patrons PDF', price: '4 $' });
  if (!member.hasCommunity) missing.push({ key: 'community', label: '+ Communauté', price: '3 $' });
  if (!member.hasAdFree) missing.push({ key: 'adFree', label: '+ Sans pub', price: '4 $' });

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-4xl rounded-2xl border border-white/10 bg-[#0e0e14]/95 backdrop-blur-xl px-4 py-3 shadow-2xl shadow-black/60">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-2.5 w-2.5 rounded-full bg-amber-400 shrink-0 shadow-[0_0_12px_rgba(251,191,36,0.8)]" />
          <div className="truncate">
            <p className="text-[11px] uppercase tracking-wider text-white/50">Plan actuel</p>
            <p className="text-sm font-semibold text-white truncate">
              {activeLabels.length > 0 ? activeLabels.join(' · ') : 'Aucun avantage actif'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {missing.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => onAddOption(opt.key)}
              className="rounded-xl border border-amber-400/30 bg-amber-400/10 hover:bg-amber-400/20 px-3 py-1.5 text-xs font-semibold text-amber-300 transition cursor-pointer"
            >
              {opt.label} <span className="text-white/60">({opt.price}/mois)</span>
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenConfigurator}
            className="rounded-xl bg-amber-400 hover:bg-amber-300 px-3.5 py-1.5 text-xs font-bold text-black transition cursor-pointer"
          >
            Gérer mon plan
          </button>
        </div>
      </div>
    </div>
  );
}

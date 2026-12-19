'use client';

import React from 'react';

type Props = {
  title: string;
  description: string;
  priceLabel: string;
  onUnlock: () => void;
};

export function LockedFeatureCard({ title, description, priceLabel, onUnlock }: Props) {
  return (
    <div className="rounded-2xl border border-amber-400/20 bg-gradient-to-br from-[#14141f] to-[#0a0a0a] p-8 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-400/10 text-amber-300 text-xl">
        🔒
      </div>
      <h3 className="text-lg font-bold text-white mb-2">{title}</h3>
      <p className="mx-auto max-w-md text-sm text-white/60 mb-6">{description}</p>
      <button
        type="button"
        onClick={onUnlock}
        className="rounded-xl bg-amber-400 hover:bg-amber-300 px-5 py-2.5 text-sm font-bold text-black transition cursor-pointer"
      >
        Débloquer cette option ({priceLabel})
      </button>
    </div>
  );
}

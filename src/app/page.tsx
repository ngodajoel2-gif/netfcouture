'use client';

import React, { useState } from 'react';
import {
  Play,
  Download,
  Scissors,
  Sparkles,
  CheckCircle2,
  Repeat,
  Users,
  ShoppingBag,
  X,
} from 'lucide-react';

type VideoItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  level: string;
  duration: string;
  thumbnail: string;
  videoUrl: string;
  patterns: { id: string; title: string; format: string; size: string; fileUrl: string }[];
  supplies: { item: string; quantity: string }[];
};

const CATALOG: VideoItem[] = [
  {
    id: '1',
    title: 'La Veste Tailleur Parfaite',
    description:
      'Maîtrisez la coupe, l’entoilage et la pose d’une doublure couture en 6 épisodes détaillés avec patrons multi-tailles inclus.',
    category: 'Formation',
    level: 'Intermédiaire',
    duration: '45 min',
    thumbnail: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1200&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    patterns: [
      { id: 'p1', title: 'Patron Veste Tailleur (XS au 5XL)', format: 'PDF A4 / US Letter', size: '14 Mo', fileUrl: '#' },
      { id: 'p2', title: 'Planche Imprimeur Grand Format', format: 'PDF A0', size: '22 Mo', fileUrl: '#' },
    ],
    supplies: [
      { item: 'Gabardine de laine ou crêpe épais', quantity: '2,20 m (XS-M) / 2,60 m (L-5XL)' },
      { item: 'Doublure viscose / Bemberg', quantity: '1,60 m' },
      { item: 'Thermocollant tissé', quantity: '1,00 m' },
      { item: 'Boutons 22 mm', quantity: '4 pièces' },
    ],
  },
  {
    id: '2',
    title: 'Défi Couture : 3 Heures, 1 Robe de Soirée',
    description:
      'Quatre créateurs s’affrontent sous tension avec 5 mètres de satin et un seul objectif : décrocher le titre de l’épisode.',
    category: 'Émission',
    level: 'Tous niveaux',
    duration: '52 min',
    thumbnail: 'https://images.unsplash.com/photo-1520006403909-838d6b92c22e?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    patterns: [
      { id: 'p3', title: 'Patron Robe Drapée Express', format: 'PDF A4', size: '8 Mo', fileUrl: '#' },
    ],
    supplies: [
      { item: 'Satin de soie ou polyester fluide', quantity: '3,00 m' },
      { item: 'Fermeture éclair invisible 40 cm', quantity: '1 pièce' },
    ],
  },
  {
    id: '3',
    title: 'Concours Mensuel : Upcycling Denim',
    description:
      'Transformez un vieux jean en pièce haute couture. Soumettez votre création et votez pour les finalistes du mois.',
    category: 'Concours',
    level: 'Créatif',
    duration: '28 min',
    thumbnail: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    patterns: [
      { id: 'p4', title: 'Guide de transformation & découpe', format: 'PDF A4', size: '5 Mo', fileUrl: '#' },
    ],
    supplies: [
      { item: 'Jean brut usagé', quantity: '2 pièces' },
      { item: 'Aiguille Jeans n°100', quantity: '1 paquet' },
    ],
  },
];

export default function NetfcoutureHome() {
  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [activeTab, setActiveTab] = useState<'patterns' | 'supplies' | 'community'>('patterns');
  const [loopMode, setLoopMode] = useState(false);

  const featured = CATALOG[0];
  const shopifyUrl =
    process.env.NEXT_PUBLIC_SHOPIFY_CHECKOUT_URL || 'https://ta-boutique.myshopify.com';

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white font-sans">
      {/* NAVBAR */}
      <header className="fixed top-0 z-50 w-full flex items-center justify-between px-8 py-4 bg-gradient-to-b from-black/90 to-transparent backdrop-blur-sm">
        <div className="flex items-center gap-2 text-2xl font-black tracking-widest">
          <Scissors className="text-amber-400 w-7 h-7" />
          <span>
            NETF<span className="text-amber-400">COUTURE</span>
          </span>
        </div>
        <nav className="hidden md:flex items-center gap-6 text-sm text-neutral-300">
          <a href="#catalogue" className="hover:text-white transition">Formations</a>
          <a href="#catalogue" className="hover:text-white transition">Émissions</a>
          <a href="#catalogue" className="hover:text-white transition">Concours</a>
          <a href="#catalogue" className="hover:text-white transition">Patrons PDF</a>
        </nav>
        <a
          href={shopifyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-5 py-2.5 rounded-full text-sm transition"
        >
          <ShoppingBag className="w-4 h-4" />
          S’abonner via Shopify
        </a>
      </header>

      {/* HERO BANNIÈRE */}
      <section
        className="relative h-[80vh] w-full bg-cover bg-center flex items-end"
        style={{ backgroundImage: `url(${featured.thumbnail})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-[#0B0B0F]/50 to-transparent" />
        <div className="relative z-10 max-w-2xl px-8 pb-20 space-y-5">
          <span className="inline-flex items-center gap-2 bg-amber-400/20 text-amber-300 border border-amber-400/40 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Original NETFCOUTURE
          </span>
          <h1 className="text-5xl md:text-6xl font-extrabold leading-tight">
            {featured.title}
          </h1>
          <p className="text-neutral-300 text-lg">{featured.description}</p>
          <div className="flex flex-wrap gap-4 pt-2">
            <button
              onClick={() => {
                setSelectedVideo(featured);
                setActiveTab('patterns');
              }}
              className="flex items-center gap-2 bg-white text-black hover:bg-neutral-200 font-bold px-7 py-3 rounded-lg transition cursor-pointer"
            >
              <Play className="w-5 h-5 fill-black" /> Regarder & Télécharger le patron
            </button>
          </div>
        </div>
      </section>

      {/* CATALOGUE STYLE NETFLIX */}
      <main id="catalogue" className="px-8 pb-24 space-y-10 -mt-10 relative z-20">
        <section>
          <h2 className="text-2xl font-bold mb-5">Tendances & Formations à la une</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CATALOG.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setSelectedVideo(item);
                  setActiveTab('patterns');
                }}
                className="group bg-[#15151C] rounded-xl overflow-hidden border border-white/5 hover:border-amber-400/60 transition cursor-pointer"
              >
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={item.thumbnail}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-amber-400 text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                      <Play className="w-6 h-6 fill-black ml-0.5" />
                    </div>
                  </div>
                  <span className="absolute top-3 left-3 bg-black/75 text-amber-300 text-xs px-2.5 py-1 rounded-md font-semibold">
                    {item.category}
                  </span>
                </div>
                <div className="p-4 space-y-1">
                  <h3 className="font-bold text-lg">{item.title}</h3>
                  <p className="text-xs text-neutral-400">
                    {item.level} • {item.duration} • {item.patterns.length} patron(s) PDF
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* LECTEUR VIDÉO + ONGLETS SOUS LA VIDÉO */}
      {selectedVideo && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md overflow-y-auto p-4 md:p-10">
          <div className="max-w-5xl mx-auto bg-[#13131A] rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <div>
                <h2 className="text-xl font-bold">{selectedVideo.title}</h2>
                <p className="text-xs text-neutral-400">{selectedVideo.category} • {selectedVideo.level}</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setLoopMode(!loopMode)}
                  className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition cursor-pointer ${
                    loopMode
                      ? 'bg-amber-400 text-black border-amber-400 font-bold'
                      : 'border-white/20 text-neutral-300 hover:border-white'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  Mode Atelier {loopMode ? '(Boucle ON)' : '(Boucle OFF)'}
                </button>
                <button
                  onClick={() => setSelectedVideo(null)}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* VIDÉO */}
            <div className="bg-black aspect-video w-full">
              <video
                src={selectedVideo.videoUrl}
                controls
                loop={loopMode}
                className="w-full h-full"
              />
            </div>

            {/* ONGLETS SOUS LA VIDÉO */}
            <div className="p-6">
              <div className="flex gap-6 border-b border-white/10 mb-6">
                <button
                  onClick={() => setActiveTab('patterns')}
                  className={`pb-3 text-sm font-semibold border-b-2 transition cursor-pointer ${
                    activeTab === 'patterns'
                      ? 'border-amber-400 text-amber-400'
                      : 'border-transparent text-neutral-400 hover:text-white'
                  }`}
                >
                  Patrons & Fiches Techniques ({selectedVideo.patterns.length})
                </button>
                <button
                  onClick={() => setActiveTab('supplies')}
                  className={`pb-3 text-sm font-semibold border-b-2 transition cursor-pointer ${
                    activeTab === 'supplies'
                      ? 'border-amber-400 text-amber-400'
                      : 'border-transparent text-neutral-400 hover:text-white'
                  }`}
                >
                  Fournitures & Métrage
                </button>
                <button
                  onClick={() => setActiveTab('community')}
                  className={`pb-3 text-sm font-semibold border-b-2 transition cursor-pointer ${
                    activeTab === 'community'
                      ? 'border-amber-400 text-amber-400'
                      : 'border-transparent text-neutral-400 hover:text-white'
                  }`}
                >
                  Galerie de la communauté
                </button>
              </div>

              {/* CONTENU ONGLET 1 : PATRONS */}
              {activeTab === 'patterns' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedVideo.patterns.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between bg-[#1B1B24] p-4 rounded-xl border border-white/10"
                    >
                      <div>
                        <p className="font-semibold">{p.title}</p>
                        <p className="text-xs text-neutral-400">
                          {p.format} • {p.size}
                        </p>
                      </div>
                      <a
                        href={p.fileUrl}
                        download
                        className="flex items-center gap-2 bg-amber-400 hover:bg-amber-300 text-black font-bold px-4 py-2 rounded-lg text-sm transition"
                      >
                        <Download className="w-4 h-4" /> Télécharger
                      </a>
                    </div>
                  ))}
                </div>
              )}

              {/* CONTENU ONGLET 2 : FOURNITURES */}
              {activeTab === 'supplies' && (
                <div className="space-y-3">
                  {selectedVideo.supplies.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-[#1B1B24] px-4 py-3 rounded-lg border border-white/5"
                    >
                      <span className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-amber-400" />
                        {s.item}
                      </span>
                      <span className="text-sm text-neutral-300 font-medium">{s.quantity}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* CONTENU ONGLET 3 : COMMUNAUTÉ */}
              {activeTab === 'community' && (
                <div className="text-center py-8 bg-[#1B1B24] rounded-xl border border-dashed border-white/15">
                  <Users className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                  <p className="font-semibold">Partagez votre création terminée</p>
                  <p className="text-xs text-neutral-400 mt-1">
                    Les abonnés peuvent poster leurs photos et participer au concours mensuel.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
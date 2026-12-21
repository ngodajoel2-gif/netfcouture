'use client';
import CommunityFeedTab from '@/components/CommunityFeedTab';
import CommunityGallery from '@/components/CommunityGallery';
import { FloatingPlanBar } from '@/components/FloatingPlanBar';
import { LockedFeatureCard } from '@/components/LockedFeatureCard';

import React, { useEffect, useState } from 'react';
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
  UserCheck,
  LogOut,
  ShieldCheck,
  RefreshCw,
  CreditCard,
  Lock,
} from 'lucide-react';

type VideoPattern = {
  id: string;
  title: string;
  format?: string | null;
  size?: string | null;
  fileUrl: string;
};

type VideoSupply = {
  id?: string;
  item: string;
  quantity: string;
};

type VideoItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  level: string;
  duration: string;
  thumbnail: string;
  videoUrl: string;
  isFeatured?: boolean;
  patterns: VideoPattern[];
  seriesId?: string | null;
  seriesTitle?: string | null;
  episodeNumber?: number | null;
  seriesEpisodes?: Array<{
    id: string;
    title: string;
    description?: string;
    category?: string;
    level?: string;
    duration?: string;
    thumbnail?: string;
    videoUrl: string;
    episodeNumber?: number | null;
    patterns?: VideoPattern[];
    supplies?: any[];
  }>;
  supplies: VideoSupply[];
};

type MemberUser = {
  id: string;
  email: string;
  name: string | null;
  isActiveSubscriber: boolean;
  subscriptionEnd?: string | null;
};

const FALLBACK_CATALOG: VideoItem[] = [
  {
    id: '1',
    title: 'La Veste Tailleur Parfaite',
    description:
      'Maitrisez la coupe, l entoilage et la pose d une doublure couture en 6 episodes detailles avec patrons multi-tailles inclus.',
    category: 'Formation',
    level: 'Intermediaire',
    duration: '45 min',
    thumbnail: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1200&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    isFeatured: true,
    patterns: [
      { id: 'p1', title: 'Patron Veste Tailleur (XS au 5XL)', format: 'PDF A4 / US Letter', size: '14 Mo', fileUrl: '#' },
      { id: 'p2', title: 'Planche Imprimeur Grand Format', format: 'PDF A0', size: '22 Mo', fileUrl: '#' },
    ],
    supplies: [
      { item: 'Gabardine de laine ou crepe epais', quantity: '2,20 m (XS-M) / 2,60 m (L-5XL)' },
      { item: 'Doublure viscose / Bemberg', quantity: '1,60 m' },
      { item: 'Thermocollant tisse', quantity: '1,00 m' },
      { item: 'Boutons 22 mm', quantity: '4 pieces' },
    ],
  },
  {
    id: '2',
    title: 'Defi Couture : 3 Heures, 1 Robe de Soiree',
    description:
      'Quatre createurs s affrontent sous tension avec 5 metres de satin et un seul objectif : decrocher le titre de l episode.',
    category: 'Emission',
    level: 'Tous niveaux',
    duration: '52 min',
    thumbnail: 'https://images.unsplash.com/photo-1520006403909-838d6b92c22e?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    patterns: [
      { id: 'p3', title: 'Patron Robe Drapee Express', format: 'PDF A4', size: '8 Mo', fileUrl: '#' },
    ],
    supplies: [
      { item: 'Satin de soie ou polyester fluide', quantity: '3,00 m' },
      { item: 'Fermeture eclair invisible 40 cm', quantity: '1 piece' },
    ],
  },
  {
    id: '3',
    title: 'Concours Mensuel : Upcycling Denim',
    description:
      'Transformez un vieux jean en piece haute couture. Soumettez votre creation et votez pour les finalistes du mois.',
    category: 'Concours',
    level: 'Creatif',
    duration: '28 min',
    thumbnail: 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    patterns: [
      { id: 'p4', title: 'Guide de transformation et decoupe', format: 'PDF A4', size: '5 Mo', fileUrl: '#' },
    ],
    supplies: [
      { item: 'Jean brut usage', quantity: '2 pieces' },
      { item: 'Aiguille Jeans n 100', quantity: '1 paquet' },
    ],
  },
];




function resolveCardImage(item: any): string {
  const seriesImg = item?.coverImage;
  const raw = seriesImg || item?.thumbnail || "";
  if (raw) {
    if (raw.startsWith("/uploads/")) {
      const sep = raw.includes("?") ? "&" : "?";
      return `${raw}${sep}v=${Date.now()}`;
    }
    return raw;
  }
  return getFallbackThumbnail(item?.videoUrl);
}



type HomeCardItem = VideoItem & {
  _isSeriesCard?: boolean;
  _seriesTitle?: string;
  _episodeCount?: number;
  _episodes?: VideoItem[];
};

function groupHomeCardsBySeries(items: VideoItem[]): HomeCardItem[] {
  const seenSeries = new Set<string>();
  const result: HomeCardItem[] = [];
  for (const item of items) {
    const sid = item?.seriesId;
    if (sid) {
      if (seenSeries.has(sid)) continue;
      seenSeries.add(sid);
      const episodes = items.filter((v) => v?.seriesId === sid);
      result.push({
        ...item,
        _isSeriesCard: true,
        _seriesTitle: item?.seriesTitle || item?.title,
        _episodeCount: episodes.length,
        _episodes: episodes,
      });
    } else {
      result.push(item);
    }
  }
  return result;
}
function resolveTikTokPoster(item: any): string {
  const explicit =
    item?.series?.coverImage ||
    item?.coverImage ||
    item?.thumbnailUrl ||
    item?.thumbnail ||
    "";
  if (explicit) {
    if (explicit.startsWith("/uploads/")) {
      const sep = explicit.includes("?") ? "&" : "?";
      return `${explicit}${sep}v=${Date.now()}`;
    }
    return explicit;
  }
  return getFallbackThumbnail(item?.videoUrl);
}

function getFallbackThumbnail(videoUrl?: string | null): string {
  const m = (videoUrl || "").match(/([a-f0-9]{32})/i);
  if (m?.[1]) {
    return `https://customer-jgvhwz522mmngc3i.cloudflarestream.com/${m[1]}/thumbnails/thumbnail.jpg?time=1s&height=450`;
  }
  return "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1200&q=80";
}

function getCloudflareStreamIframeUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // UID Cloudflare Stream (32 hex chars)
  if (/^[a-f0-9]{32}$/i.test(trimmed)) {
    return `https://customer-jgvhwz522mmngc3i.cloudflarestream.com/${trimmed}/iframe`;
  }

  // URL iframe deja formatee
  if (trimmed.includes("cloudflarestream.com/") && trimmed.includes("/iframe")) {
    return trimmed;
  }

  // URL manifest HLS / DASH ou watch Cloudflare Stream
  const m = trimmed.match(/cloudflarestream\.com\/([a-f0-9]{32})/i);
  if (m?.[1]) {
    return `https://customer-jgvhwz522mmngc3i.cloudflarestream.com/${m[1]}/iframe`;
  }

  return null;
}

export default function NetfcoutureHome() {
  const [catalog, setCatalog] = useState<VideoItem[]>(FALLBACK_CATALOG);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(null);
  const [copiedPwd, setCopiedPwd] = useState(false);

  async function handleForgotSubmit() {
    if (!forgotEmail.trim()) return;
    setForgotLoading(true);
    setForgotMsg(null);
    setGeneratedPassword(null);
    setCopiedPwd(false);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setForgotMsg(data.error || "Impossible de reinitialiser le mot de passe.");
      } else {
        const pwd = data.tempPassword || data.temporaryPassword || data.newPassword || data.password || null;
        if (pwd) {
          setGeneratedPassword(String(pwd));
          setForgotMsg("Nouveau mot de passe temporaire genere. Copiez-le ci-dessous.");
        } else {
          setForgotMsg(data.message || "Demande envoyee. Verifiez votre e-mail ou votre tableau admin.");
        }
      }
    } catch {
      setForgotMsg("Erreur reseau. Reessayez.");
    } finally {
      setForgotLoading(false);
    }
  }

  async function handleCopyGeneratedPassword() {
    if (!generatedPassword) return;
    try {
      await navigator.clipboard.writeText(generatedPassword);
      setCopiedPwd(true);
      setTimeout(() => setCopiedPwd(false), 2000);
    } catch {}
  }

  const [selectedVideo, setSelectedVideo] = useState<VideoItem | null>(null);
  const [activeTab, setActiveTab] = useState<'patterns' | 'supplies' | 'community'>('patterns');
  const [loopMode, setLoopMode] = useState(false);

  const [member, setMember] = useState<MemberUser | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [syncingStatus, setSyncingStatus] = useState(false);
  const [checkoutBanner, setCheckoutBanner] = useState<string | null>(null);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  useEffect(() => {
    if (!planModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [planModalOpen]);
  const [pendingOpenConfigurator, setPendingOpenConfigurator] = useState(false);
  const [planEmail, setPlanEmail] = useState('');
  const [optVideos, setOptVideos] = useState(false);
  const [optPatterns, setOptPatterns] = useState(false);
  const [optCommunity, setOptCommunity] = useState(false);
  const [optAdFree, setOptAdFree] = useState(false);
  const [donationPlatformQty, setDonationPlatformQty] = useState(0);
  const [donationCreatorQty, setDonationCreatorQty] = useState(0);
  const [usePromoGoda, setUsePromoGoda] = useState(false);
  const [copiedPromo, setCopiedPromo] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const featured = catalog.find((v) => v.isFeatured) || catalog[0] || FALLBACK_CATALOG[0];
  const isSubscribed = Boolean(member?.isActiveSubscriber);

  async function refreshMemberSession(showFeedback = false) {
    if (showFeedback) setSyncingStatus(true);
    try {
      const savedToken =
        typeof window !== 'undefined' ? window.localStorage.getItem('netfcouture_token') || '' : '';
      const headers: Record<string, string> = {};
      if (savedToken) {
        headers.Authorization = `Bearer ${savedToken}`;
      }
      const res = await fetch('/api/auth/me', {
        headers,
        credentials: 'include',
        cache: 'no-store',
      });
      const data = await res.json();
      if (data?.authenticated && data?.user) {
        setMember(data.user);
      } else {
        setMember(null);
      }
    } catch {
      // ignorer erreur reseau
    } finally {
      if (showFeedback) setSyncingStatus(false);
    }
  }

  useEffect(() => {
    let active = true;

    fetch('/api/videos', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.videos) && data.videos.length > 0) {
          setCatalog(data.videos);
        }
      })
      .catch(() => {});

    refreshMemberSession(false);

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('checkout') === 'return') {
        setCheckoutBanner('Retour depuis Shopify : votre statut d abonnement a ete verifie.');
        window.history.replaceState({}, '', '/');
      }
    }

    return () => {
      active = false;
    };
  }, []);

  function openPlanConfigurator(targetEmail?: string) {
    if (!member) {
      setPendingOpenConfigurator(true);
      setAuthMode('register');
      setAuthModalOpen(true);
      return;
    }
    const cleanEmail = (targetEmail || member.email || planEmail || '').trim().toLowerCase();
    setPlanEmail(cleanEmail);
    setPlanModalOpen(true);
  }
  function goToShopifyCheckout(targetEmail?: string) {
    const cleanEmail = (targetEmail || member?.email || planEmail || '').trim().toLowerCase();
    const params = new URLSearchParams();

    if (cleanEmail) params.set('email', cleanEmail);
    params.set('videos', '1');
    if (optPatterns) params.set('patterns', '1');
    if (optCommunity) params.set('community', '1');
    if (optAdFree) params.set('adFree', '1');

    const donPlatform = Math.max(0, Math.min(500, Math.floor(Number(donationPlatformQty) || 0)));
    const donCreator = Math.max(0, Math.min(500, Math.floor(Number(donationCreatorQty) || 0)));
    if (donPlatform > 0) params.set('donationPlatform', String(donPlatform));
    if (donCreator > 0) params.set('donationCreator', String(donCreator));

    if (usePromoGoda) params.set('promo', 'GODA');

    window.location.href = `/api/checkout?${params.toString()}`;
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);
    setAuthLoading(true);

    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authMode === 'login'
          ? { email: emailInput, password: passwordInput }
          : { name: nameInput, email: emailInput, password: passwordInput };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthError(data?.error || 'Authentification impossible.');
      } else {
        if (data?.token && typeof window !== 'undefined') {
          window.localStorage.setItem('netfcouture_token', data.token);
        }
        const loggedUser: MemberUser | null = data.user || null;
        setMember(loggedUser);
        setAuthNotice(
          authMode === 'login'
            ? 'Connexion reussie.'
            : 'Compte cree ! Redirection vers le paiement Shopify...'
        );
        setPasswordInput('');

        setTimeout(() => {
          setAuthModalOpen(false);
          setAuthNotice(null);
          if (authMode === 'register' && loggedUser) {
            setOptVideos(false);
            setDonationPlatformQty(0);
            setDonationCreatorQty(0);
            setUsePromoGoda(false);
            setPlanEmail((loggedUser.email || '').trim().toLowerCase());
            setPlanModalOpen(true);
          }
        }, 650);
      }
    } catch {
      setAuthError('Erreur reseau lors de la requete.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {}
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('netfcouture_token');
    }
    setMember(null);
    setProfileOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white font-sans">
      <header className="fixed top-0 z-50 w-full flex flex-wrap items-center justify-between gap-3 px-6 md:px-8 py-4 bg-gradient-to-b from-black/95 to-transparent backdrop-blur-sm">
        <div className="flex items-center gap-2 text-2xl font-black tracking-widest">
          <Scissors className="text-[#E50914] w-7 h-7" />
          <span>
            NETF<span className="text-[#E50914]">COUTURE</span>
          </span>
        </div>

        <nav className="hidden lg:flex items-center gap-5 shrink-0 text-sm text-neutral-300">
          <a href="#catalogue" className="hover:text-white transition">Formations</a>
          <a href="#catalogue" className="hover:text-white transition">Emissions</a>
          <a href="#catalogue" className="hover:text-white transition">Concours</a>
          <a href="#catalogue" className="hover:text-white transition">Patrons PDF</a>
              <button type="button" onClick={(e) => { e.stopPropagation(); setActiveTab('community'); setTimeout(() => { const el = document.getElementById('community-feed-section'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 80); }} className={`relative z-10 shrink-0 whitespace-nowrap text-sm font-semibold transition cursor-pointer ${activeTab === 'community' ? 'text-white underline underline-offset-8 decoration-[#E50914]' : 'text-neutral-200 hover:text-white'}`}>Communauté</button>
          <a href="/admin" className="flex items-center gap-1.5 text-[#E50914]/90 hover:text-amber-200 transition">
            <ShieldCheck className="w-4 h-4" /> Admin
          </a>
        </nav>

        <div className="flex items-center gap-3">
          {member ? (
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-2 bg-[#16161F] hover:bg-[#1E1E2B] border border-white/15 px-3.5 py-2 rounded-full text-xs transition cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-[#E50914] shrink-0" />
              <span className="font-semibold max-w-[140px] truncate">
                {member.name || member.email}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full font-bold ${
                  isSubscribed
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                    : 'bg-white/10 text-neutral-300'
                }`}
              >
                {isSubscribed ? 'Abonne actif' : 'Profil'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setAuthNotice(null);
                setAuthMode('login');
                setAuthModalOpen(true);
              }}
              className="px-4 py-2 rounded-full border border-white/25 hover:border-[#E50914] text-sm font-semibold text-white transition cursor-pointer"
            >
              Connexion / Inscription
            </button>
          )}

          <button
            type="button"
            onClick={() => openPlanConfigurator()}
            className="flex items-center gap-2 bg-[#E50914] hover:bg-[#b80710] text-black font-bold px-5 py-2.5 rounded-full text-sm transition cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            S abonner via Shopify
          </button>
        </div>
      </header>

      {checkoutBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-xl bg-[#161A22] border border-[#E50914]/50 text-amber-200 px-4 py-3 rounded-xl flex items-center justify-between gap-3 text-xs shadow-xl">
          <span>{checkoutBanner}</span>
          <button
            type="button"
            onClick={() => setCheckoutBanner(null)}
            className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <section
        className="relative h-[80vh] w-full bg-cover bg-center flex items-end"
        style={{ backgroundImage: `url(${featured.thumbnail})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-[#0B0B0F]/50 to-transparent" />
        <div className="relative z-10 max-w-2xl px-6 md:px-8 pb-20 space-y-5">
          <span className="inline-flex items-center gap-2 bg-[#E50914]/20 text-[#E50914] border border-[#E50914]/40 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Original NETFCOUTURE
          </span>
          <h1 className="text-5xl md:text-6xl font-extrabold leading-tight">
            {featured.title}
          </h1>
          <p className="text-neutral-300 text-lg">{featured.description}</p>
          <div className="flex flex-wrap gap-4 pt-2">
            <button
              type="button"
              onClick={() => {
                setSelectedVideo(featured);
                setActiveTab('patterns');
              }}
              className="flex items-center gap-2 bg-white text-black hover:bg-neutral-200 font-bold px-7 py-3 rounded-lg transition cursor-pointer"
            >
              <Play className="w-5 h-5 fill-black" /> Regarder et Telecharger le patron
            </button>
          </div>
        </div>
      </section>

      <main id="catalogue" className="px-6 md:px-8 pb-24 space-y-10 -mt-10 relative z-20">
        <section>
          <h2 className="text-2xl font-bold mb-5">Tendances et Formations a la une</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {groupHomeCardsBySeries(catalog).map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setSelectedVideo(item);
                  setActiveTab('patterns');
                }}
                className="group bg-[#15151C] rounded-xl overflow-hidden border border-white/5 hover:border-[#E50914]/60 transition cursor-pointer"
              >
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={resolveTikTokPoster(item)}
                    alt={item.title}
                    className="w-full h-full object-cover object-top" onError={(e) => { const img = e.currentTarget; const fb = getFallbackThumbnail(item.videoUrl); if (img.src !== fb) img.src = fb; }}
                  />
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/10 transition flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-[#E50914] text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                      <Play className="w-6 h-6 fill-black ml-0.5" />
                    </div>
                  </div>
                  <span className="absolute top-3 left-3 bg-black/75 text-[#E50914] text-xs px-2.5 py-1 rounded-md font-semibold">
                    {item.category}
                  </span>
                </div>
                <div className="p-4 space-y-1">
                  {(item.seriesTitle || item.episodeNumber) && (
                    <p className="text-[11px] uppercase tracking-wider text-red-400 font-semibold mb-1">
                      {item.seriesTitle || "Serie"}{item.episodeNumber ? ` · Ep. ${item.episodeNumber}` : ""}
                    </p>
                  )}
                  <h3 className="font-bold text-lg">{(item as HomeCardItem)._isSeriesCard ? (item as HomeCardItem)._seriesTitle : item.title}</h3>
                  <p className="text-xs text-neutral-400">
                    {item.level} • {(item as HomeCardItem)._isSeriesCard ? `${(item as HomeCardItem)._episodeCount} episode${((item as HomeCardItem)._episodeCount || 0) > 1 ? "s" : ""}` : item.duration} • {item.patterns?.length || 0} patron(s) PDF
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      
      {/* Fil communautaire principal sur l'accueil */}
      <div id="community-feed-section" className="scroll-mt-24 px-4 md:px-8 pb-16 bg-[#0a0a0a]">
        <CommunityFeedTab
          isLoggedIn={Boolean(member)}
          hasActivePlan={Boolean(isSubscribed)}
          hasCommunityAccess={Boolean(isSubscribed)}
          currentUserName={member?.name}
          onRequireAuth={() => {
            setAuthMode('login');
            setAuthModalOpen(true);
          }}
          onUpgradePlan={() => setPlanModalOpen(true)}
          onCreatePlan={() => setPlanModalOpen(true)}
        />
      </div>
    </main>

      {profileOpen && member && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#14141C] border border-white/15 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#E50914]" />
                <h2 className="text-base font-bold">Mon Profil et Abonnement</h2>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#0E0E14] border border-white/10 rounded-xl p-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-400">Membre :</span>
                <span className="font-semibold">{member.name || 'Compte NETFCOUTURE'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-400">E-mail :</span>
                <span className="font-mono text-xs">{member.email}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-neutral-400">Statut :</span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    isSubscribed
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                      : 'bg-[#E50914]/15 text-[#E50914] border border-[#E50914]/30'
                  }`}
                >
                  {isSubscribed ? 'Abonnement actif' : 'Non abonne'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-400">Expiration :</span>
                <span className="text-xs text-neutral-300">
                  {member.subscriptionEnd
                    ? new Date(member.subscriptionEnd).toLocaleDateString('fr-FR')
                    : '-'}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => goToShopifyCheckout(member.email)}
                className="flex-1 flex items-center justify-center gap-2 bg-[#E50914] hover:bg-[#b80710] text-black font-bold py-2.5 px-4 rounded-lg text-sm transition cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                {isSubscribed ? 'Renouveler via Shopify' : 'Payer l abonnement Shopify'}
              </button>

              <button
                type="button"
                onClick={() => refreshMemberSession(true)}
                disabled={syncingStatus}
                className="flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 text-white font-semibold py-2.5 px-4 rounded-lg text-sm transition cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${syncingStatus ? 'animate-spin' : ''}`} />
                {syncingStatus ? 'Synchro...' : 'Actualiser'}
              </button>
            </div>

            <div className="pt-2 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 text-xs text-red-300 hover:text-red-200 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Se deconnecter
              </button>
            </div>
          </div>
        </div>
      )}

      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#14141C] border border-white/15 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError(null);
                  }}
                  className={`text-sm font-bold pb-1 border-b-2 transition cursor-pointer ${
                    authMode === 'login'
                      ? 'border-[#E50914] text-[#E50914]'
                      : 'border-transparent text-neutral-400 hover:text-white'
                  }`}
                >
                  Connexion
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError(null);
                  }}
                  className={`text-sm font-bold pb-1 border-b-2 transition cursor-pointer ${
                    authMode === 'register'
                      ? 'border-[#E50914] text-[#E50914]'
                      : 'border-transparent text-neutral-400 hover:text-white'
                  }`}
                >
                  Creer un compte
                </button>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs text-neutral-300 mb-1">Nom ou pseudo</label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Ex. Atelier Claire"
                    className="w-full bg-[#0E0E14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#E50914]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs text-neutral-300 mb-1">Adresse e-mail</label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="membre@exemple.com"
                  className="w-full bg-[#0E0E14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#E50914]"
                />
              </div>

<div>
                <label className="block text-xs text-neutral-300 mb-1">Mot de passe</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="********"
                  className="w-full bg-[#0E0E14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#E50914]"
                />
              </div>

              {authError && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                  {authError}
                </p>
              )}

              {authNotice && (
                <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
                  {authNotice}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-[#E50914] hover:bg-[#b80710] disabled:opacity-60 text-black font-bold py-2.5 rounded-lg text-sm transition cursor-pointer"
              >
                {authLoading
                  ? 'Traitement...'
                  : authMode === 'login'
                  ? 'Se connecter'
                  : 'Creer le compte et payer via Shopify'}
              </button>
      <div className="pt-2 text-center">
        <button
          type="button"
          onClick={() => {
            setForgotMode((v) => !v);
            setForgotMsg(null);
          }}
          className="text-xs text-neutral-400 hover:text-white underline cursor-pointer"
        >
          {forgotMode ? "Fermer la reinitialisation" : "Mot de passe oublie ?"}
        </button>
      </div>

      {forgotMode && (
        <div className="mt-3 p-4 rounded-xl bg-black/70 border border-white/15 space-y-3">
          <p className="text-xs text-neutral-300">
            Entrez votre adresse e-mail pour generer un nouveau mot de passe temporaire pret a copier.
          </p>
          <div className="flex gap-2">
            <input
              type="email"
              required
              placeholder="membre@exemple.com"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              className="flex-1 bg-[#141414] border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500"
            />
            <button
              type="button"
              onClick={handleForgotSubmit}
              disabled={forgotLoading || !forgotEmail.trim()}
              className="bg-[#E50914] hover:bg-[#b80710] disabled:opacity-50 text-white px-3 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {forgotLoading ? "Generation..." : "Generer"}
            </button>
          </div>
          {forgotMsg && (
            <p className="text-xs text-neutral-300">{forgotMsg}</p>
          )}
          {generatedPassword && (
            <div className="flex items-center justify-between gap-2 bg-[#141414] border border-[#E50914]/40 rounded-lg px-3 py-2">
              <code className="text-xs font-mono text-white select-all">{generatedPassword}</code>
              <button
                type="button"
                onClick={handleCopyGeneratedPassword}
                className="bg-white text-black hover:bg-neutral-200 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer"
              >
                {copiedPwd ? "Copie !" : "Copier"}
              </button>
            </div>
          )}
        </div>
      )}
            </form>
          </div>
        </div>
      )}

      {selectedVideo && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md overflow-y-auto p-4 md:p-10 netf-modal-scroll">
          <div className="max-w-5xl mx-auto bg-[#13131A] rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <div>
                <h2 className="text-xl font-bold">{selectedVideo.title}</h2>
                <p className="text-xs text-neutral-400">{selectedVideo.category} • {selectedVideo.level}</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setLoopMode(!loopMode)}
                  className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition cursor-pointer ${
                    loopMode
                      ? 'bg-[#E50914] text-black border-[#E50914] font-bold'
                      : 'border-white/20 text-neutral-300 hover:border-white'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  Mode Atelier {loopMode ? '(Boucle ON)' : '(Boucle OFF)'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedVideo(null)}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="bg-black aspect-video w-full relative flex items-center justify-center">
              {isSubscribed ? (
                (() => {
                  const streamSrc = getCloudflareStreamIframeUrl(selectedVideo.videoUrl);
                  if (streamSrc) {
                    return (
                      <iframe
                        src={streamSrc}
                        title={selectedVideo.title}
                        className="w-full h-full min-h-[360px] border-0"
                        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
                        allowFullScreen
                      />
                    );
                  }
                  return (
                    <video
                      src={selectedVideo.videoUrl}
                      controls
                      loop={loopMode}
                      className="w-full h-full"
                    />
                  );
                })()
              ) : (
                <div className="p-6 text-center max-w-md space-y-4">
                  <Lock className="w-10 h-10 text-[#E50914] mx-auto" />
                  <h3 className="text-lg font-bold">Contenu reserve aux abonnes actifs</h3>
                  <p className="text-xs text-neutral-300">
                    Activez votre abonnement via Shopify pour visionner la video et telecharger les patrons PDF.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    {!member && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVideo(null);
                          setAuthMode('login');
                          setAuthModalOpen(true);
                        }}
                        className="px-4 py-2 rounded-lg border border-white/25 text-xs font-semibold hover:border-[#E50914] cursor-pointer"
                      >
                        Connexion / Creer un compte
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openPlanConfigurator()}
                      className="px-4 py-2 rounded-lg bg-[#E50914] hover:bg-[#b80710] text-black text-xs font-bold cursor-pointer"
                    >
                      S abonner via Shopify
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6">
              <div className="flex gap-6 border-b border-white/10 mb-6">
                <button
                  type="button"
                  onClick={() => setActiveTab('patterns')}
                  className={`pb-3 text-sm font-semibold border-b-2 transition cursor-pointer ${
                    activeTab === 'patterns'
                      ? 'border-[#E50914] text-[#E50914]'
                      : 'border-transparent text-neutral-400 hover:text-white'
                  }`}
                >
                  Patrons et Fiches Techniques ({selectedVideo.patterns?.length || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('supplies')}
                  className={`pb-3 text-sm font-semibold border-b-2 transition cursor-pointer ${
                    activeTab === 'supplies'
                      ? 'border-[#E50914] text-[#E50914]'
                      : 'border-transparent text-neutral-400 hover:text-white'
                  }`}
                >
                  Fournitures et Metrage
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('community')}
                  className={`pb-3 text-sm font-semibold border-b-2 transition cursor-pointer ${
                    activeTab === 'community'
                      ? 'border-[#E50914] text-[#E50914]'
                      : 'border-transparent text-neutral-400 hover:text-white'
                  }`}
                >
                  Galerie de la communaute
                </button>
              </div>

              {selectedVideo.seriesEpisodes && selectedVideo.seriesEpisodes.length > 1 && (
                  <div className="mb-5 p-4 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-xs uppercase tracking-wider text-neutral-400 mb-3">
                      Serie : {selectedVideo.seriesTitle || "Formation"} ({selectedVideo.seriesEpisodes.length} episodes)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedVideo.seriesEpisodes.map((ep, idx) => (
                        <button
                          key={ep.id}
                          type="button"
                          onClick={() => setSelectedVideo((prev) => prev ? {
                            ...prev,
                            id: ep.id,
                            title: ep.title,
                            description: ep.description || prev.description,
                            category: ep.category || prev.category,
                            level: ep.level || prev.level,
                            duration: ep.duration || prev.duration,
                            videoUrl: ep.videoUrl,
                            thumbnail: ep.thumbnail || getFallbackThumbnail(ep.videoUrl),
                            episodeNumber: ep.episodeNumber ?? idx + 1,
                            patterns: ep.patterns || prev.patterns,
                            supplies: ep.supplies || prev.supplies,
                          } : prev)}
                          className={`text-left px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${ep.id === selectedVideo.id ? "bg-[#E50914]/20 border-[#E50914] text-white" : "bg-black/40 border-white/10 text-neutral-300 hover:border-white/30"}`}
                        >
                          Ep. {ep.episodeNumber ?? idx + 1} — {ep.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {activeTab === 'patterns' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(selectedVideo.patterns || []).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between bg-[#1B1B24] p-4 rounded-xl border border-white/10"
                    >
                      <div>
                        <p className="font-semibold">{p.title}</p>
                        <p className="text-xs text-neutral-400">
                          {[p.format, p.size].filter(Boolean).join(' • ') || 'Patron PDF'}
                        </p>
                      </div>
                      {isSubscribed ? (
                        <a
                          href={p.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                          className="flex items-center gap-2 bg-[#E50914] hover:bg-[#b80710] text-black font-bold px-4 py-2 rounded-lg text-sm transition"
                        >
                          <Download className="w-4 h-4" /> Telecharger
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openPlanConfigurator()}
                          className="flex items-center gap-2 bg-white/10 hover:bg-white/15 text-[#E50914] font-semibold px-3.5 py-2 rounded-lg text-xs transition cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" /> Abonnement requis
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'supplies' && (
                <div className="space-y-3">
                  {(selectedVideo.supplies || []).map((s, idx) => (
                    <div
                      key={s.id || idx}
                      className="flex items-center justify-between bg-[#1B1B24] px-4 py-3 rounded-lg border border-white/5"
                    >
                      <span className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#E50914]" />
                        {s.item}
                      </span>
                      <span className="text-sm text-neutral-300 font-medium">{s.quantity}</span>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'community' && (
                <div className="space-y-8">
                  <CommunityFeedTab isLoggedIn={Boolean(member)} hasActivePlan={Boolean(isSubscribed)} hasCommunityAccess={Boolean(isSubscribed)} currentUserName={member?.name} onRequireAuth={() => { setAuthMode('login'); setAuthModalOpen(true); }} onUpgradePlan={() => setPlanModalOpen(true)} onCreatePlan={() => setPlanModalOpen(true)} />
                  <CommunityGallery
                    videoId={selectedVideo?.id || null}
                    isLoggedIn={Boolean(member)}
                    hasActivePlan={Boolean(isSubscribed)}
                    hasCommunityAccess={Boolean(isSubscribed)}
                    onRequireAuth={() => { setAuthMode('login'); setAuthModalOpen(true); }}
                    onUpgradePlan={() => setPlanModalOpen(true)}
                    onCreatePlan={() => setPlanModalOpen(true)}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    
      {planModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-hidden">
          <div className="w-full max-w-xl bg-[#14141C] border border-white/15 rounded-2xl p-5 shadow-2xl text-white flex flex-col max-h-[calc(100vh-2rem)] overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 shrink-0">
              <div>
                <h2 className="text-lg font-bold">Choisir votre formule personnalisée</h2>
                <p className="text-xs text-white/60">Abonnement mensuel via Shopify (jngoda.com)</p>
              </div>
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm">
              <label className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer">
                <span className="flex items-center gap-2.5">
                  <input type="checkbox" checked={optVideos} onChange={(e) => setOptVideos(e.target.checked)} />
                  <span>NETFCOUTURE - Vidéos &amp; Formations</span>
                </span>
                <span className="text-[#E50914] font-semibold">4 €/mois</span>
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer">
                <span className="flex items-center gap-2.5">
                  <input type="checkbox" checked={optPatterns} onChange={(e) => setOptPatterns(e.target.checked)} />
                  <span>Patrons &amp; Ressources PDF</span>
                </span>
                <span className="text-[#E50914] font-semibold">+3 €/mois</span>
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer">
                <span className="flex items-center gap-2.5">
                  <input type="checkbox" checked={optCommunity} onChange={(e) => setOptCommunity(e.target.checked)} />
                  <span>Espace Communauté</span>
                </span>
                <span className="text-[#E50914] font-semibold">+2 €/mois</span>
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer">
                <span className="flex items-center gap-2.5">
                  <input type="checkbox" checked={optAdFree} onChange={(e) => setOptAdFree(e.target.checked)} />
                  <span>Sans Publicité</span>
                </span>
                <span className="text-[#E50914] font-semibold">+3 €/mois</span>
              </label>

              <div className="flex items-center justify-between gap-4 rounded-xl bg-[#141418] border border-white/10 px-4 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-white">Don Plateforme</p>
                  <p className="text-xs text-neutral-400">Montant libre (1 €/mois × quantité)</p>
                </div>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={donationPlatformQty}
                  onChange={(e) => setDonationPlatformQty(Math.max(0, Math.min(500, Number(e.target.value) || 0)))}
                  className="w-24 shrink-0 bg-[#0E0E14] border border-white/15 rounded-lg px-3 py-2 text-sm text-white text-right"
                />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl bg-[#141418] border border-white/10 px-4 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-white">Don créateur-trice</p>
                  <p className="text-xs text-neutral-400">1 €/mois × quantité</p>
                </div>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={donationCreatorQty}
                  onChange={(e) => setDonationCreatorQty(Math.max(0, Math.min(500, Number(e.target.value) || 0)))}
                  className="w-24 shrink-0 bg-[#0E0E14] border border-white/15 rounded-lg px-3 py-2 text-sm text-white text-right"
                />
              </div>

            <div className="p-3 rounded-xl bg-[#E50914]/10 border border-[#E50914]/30 flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-amber-200 cursor-pointer">
                <input type="checkbox" checked={usePromoGoda} onChange={(e) => setUsePromoGoda(e.target.checked)} />
                <span>Appliquer le code GODA (2 mois offerts / +60j)</span>
              </label>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText('GODA');
                    setCopiedPromo(true);
                    setTimeout(() => setCopiedPromo(false), 1800);
                  } catch {}
                }}
                className="px-2.5 py-1 rounded-md bg-[#E50914] text-black text-xs font-bold cursor-pointer"
              >
                {copiedPromo ? 'Copié' : 'Copier GODA'}
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-white/70">Adresse e-mail (optionnel)</label>
              <input
                type="email"
                value={planEmail}
                onChange={(e) => setPlanEmail(e.target.value)}
                placeholder={member?.email || 'vous@exemple.com'}
                className="w-full bg-black/50 border border-white/20 rounded-lg px-3 py-2 text-sm"
              />
            </div>

            
</div>
<div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm  bg-[#141418]/95 backdrop-blur-md pt-3 pb-1 border-t border-white/10 shrink-0 border-t border-white/10 pt-3">
              <span className="text-white/75 font-medium">Total estimé / mois</span>
              <span className="text-[#E50914] font-bold text-base">
                {(
                  (optVideos ? 4 : 0) +
                  (optPatterns ? 3 : 0) +
                  (optCommunity ? 2 : 0) +
                  (optAdFree ? 3 : 0) +
                  donationPlatformQty * 1 +
                  donationCreatorQty * 1
                ).toFixed(2)}{' '}
                €/mois
              </span>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-white/20 text-sm cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => goToShopifyCheckout(planEmail)}
                className="px-5 py-2.5 rounded-lg bg-[#E50914] hover:bg-[#b80710] text-black font-bold text-sm cursor-pointer"
              >
                Continuer vers Shopify
              </button>
            </div>
          </div>
        </div>
      )}</div>
  );
}


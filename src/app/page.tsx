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

  _seriesDescription?: string;
};


type PlanEntitlements = {
  isAuthenticated: boolean;
  isActiveSub: boolean;
  canWatchVideos: boolean;
  canDownloadPatterns: boolean;
  canAccessCommunity: boolean;
  adFree: boolean;
};

function resolvePlanEntitlements(user: any): PlanEntitlements {
  if (!user) {
    return {
      isAuthenticated: false,
      isActiveSub: false,
      canWatchVideos: false,
      canDownloadPatterns: false,
      canAccessCommunity: false,
      adFree: false,
    };
  }

  if (user.role === "ADMIN" || user.isAdmin === true) {
    return {
      isAuthenticated: true,
      isActiveSub: true,
      canWatchVideos: true,
      canDownloadPatterns: true,
      canAccessCommunity: true,
      adFree: true,
    };
  }

  const sub = user.subscription || user.activeSubscription || user.plan || {};
  const status = String(
    user.subscriptionStatus || sub.status || user.status || ""
  ).toUpperCase();
  const isActiveSub =
    status === "ACTIVE" ||
    status === "TRIALING" ||
    user.isSubscribed === true ||
    user.hasActiveSubscription === true ||
    sub.active === true;

  if (!isActiveSub) {
    return {
      isAuthenticated: true,
      isActiveSub: false,
      canWatchVideos: false,
      canDownloadPatterns: false,
      canAccessCommunity: false,
      adFree: false,
    };
  }

  const tokens = [
    ...(Array.isArray(user.features) ? user.features : []),
    ...(Array.isArray(user.addons) ? user.addons : []),
    ...(Array.isArray(user.options) ? user.options : []),
    ...(Array.isArray(user.entitlements) ? user.entitlements : []),
    ...(Array.isArray(sub.features) ? sub.features : []),
    ...(Array.isArray(sub.addons) ? sub.addons : []),
    ...(Array.isArray(sub.options) ? sub.options : []),
    ...(Array.isArray(sub.entitlements) ? sub.entitlements : []),
  ]
    .map((x: any) =>
      typeof x === "string"
        ? x
        : String(x?.code || x?.key || x?.name || x?.slug || "")
    )
    .map((x: string) => x.toLowerCase());

  const hasToken = (patterns: string[]) =>
    tokens.some((t) => patterns.some((pat) => t.includes(pat)));

  const canWatchVideos =
    user.hasVideos === true ||
    user.canWatchVideos === true ||
    sub.hasVideos === true ||
    sub.videos === true ||
    hasToken(["video", "formation", "netfcouture", "cours", "stream"]);

  const canDownloadPatterns =
    user.hasPatterns === true ||
    user.canDownloadPatterns === true ||
    sub.hasPatterns === true ||
    sub.patterns === true ||
    hasToken(["patron", "pattern", "pdf", "ressource"]);

  const canAccessCommunity =
    user.hasCommunity === true ||
    user.communityAccess === true ||
    user.includeCommunity === true ||
    user.communityEnabled === true ||
    sub.hasCommunity === true ||
    sub.community === true ||
    sub.includeCommunity === true ||
    sub.communityEnabled === true ||
    hasToken(["communaut", "community"]);

  const adFree =
    user.adFree === true ||
    user.noAds === true ||
    sub.adFree === true ||
    sub.noAds === true ||
    hasToken(["sans pub", "ad-free", "adfree", "no_ads", "no-ads"]);

  return {
    isAuthenticated: true,
    isActiveSub: true,
    canWatchVideos,
    canDownloadPatterns,
    canAccessCommunity,
    adFree,
  };
}

function hasCommunityPlanAccess(user: any): boolean {
  return resolvePlanEntitlements(user).canAccessCommunity;
}

function ModalCommunityFeed({
  videoId,
  currentUser,
  onOpenCheckout,
}: {
  videoId: string;
  currentUser: any;
  onOpenCheckout?: () => void;
}) {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"recent" | "popular">("recent");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const [fetchedUser, setFetchedUser] = useState<any>(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d) return;
        setFetchedUser(d.user || d.me || d);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const effectiveUser =
    currentUser && fetchedUser
      ? { ...fetchedUser, ...currentUser, subscription: currentUser.subscription || fetchedUser.subscription || fetchedUser.plan }
      : (currentUser || fetchedUser);
  const entitlements = resolvePlanEntitlements(effectiveUser);
  const canAccess = entitlements.canAccessCommunity;

  const loadPosts = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/community", { cache: "no-store" });
      if (!res.ok) throw new Error("Impossible de charger la communauté");
      const data = await res.json();
      const raw = Array.isArray(data) ? data : (data.posts || data.items || data.creations || []);
      const filteredByVideo = videoId
        ? raw.filter((item: any) => !item.videoId || item.videoId === videoId)
        : raw;
      setPosts(filteredByVideo.length > 0 ? filteredByVideo : raw);
    } catch (e: any) {
      setErrorMsg(e?.message || "Erreur de chargement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (canAccess) {
      loadPosts();
    }
  }, [videoId, canAccess]);

  if (!canAccess) {
    return (
      <div className="rounded-xl border border-[#E50914]/40 bg-[#171a1e] p-5 space-y-3">
        <p className="text-xs uppercase tracking-wider text-[#E50914] font-semibold">
          Option Communauté requise
        </p>
        <h4 className="text-base font-bold text-white">
          Le Fil des créations est réservé aux membres avec l'option Communauté
        </h4>
        <p className="text-sm text-neutral-300">
          Activez l'option Communauté sur votre abonnement pour publier vos réalisations, liker et commenter.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              if (onOpenCheckout) {
                onOpenCheckout();
                return;
              }
              const el = document.querySelector('[data-checkout-trigger], #plans, #abonnement');
              if (el instanceof HTMLElement) {
                el.click();
                el.scrollIntoView({ behavior: "smooth" });
              } else {
                window.location.href = "/#plans";
              }
            }}
            className="px-4 py-2 rounded-lg bg-[#E50914] hover:bg-[#c40812] text-sm font-semibold text-white transition cursor-pointer"
          >
            Mettre à jour mon plan / Ajouter l'option Communauté
          </button>
        </div>
      </div>
    );
  }

  const visiblePosts = [...posts]
    .filter((p) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        String(p.title || "").toLowerCase().includes(q) ||
        String(p.content || p.body || p.description || "").toLowerCase().includes(q) ||
        String(p.author?.name || p.user?.name || "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sort === "popular") {
        const la = (a.likesCount ?? a._count?.likes ?? (Array.isArray(a.likes) ? a.likes.length : 0)) || 0;
        const lb = (b.likesCount ?? b._count?.likes ?? (Array.isArray(b.likes) ? b.likes.length : 0)) || 0;
        return lb - la;
      }
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

  const handleCreatePost = async (e: any) => {
    e.preventDefault();
    if (!title.trim() && !body.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "Création",
          content: body.trim(),
          body: body.trim(),
          imageUrl: imageUrl.trim() || undefined,
          videoId,
        }),
      });
      if (!res.ok) throw new Error("Publication impossible");
      setTitle("");
      setBody("");
      setImageUrl("");
      setShowForm(false);
      await loadPosts();
    } catch (e: any) {
      setErrorMsg(e?.message || "Erreur lors de la publication");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (postId: string) => {
    try {
      await fetch(`/api/community/${postId}/like`, { method: "POST" });
      await loadPosts();
    } catch {}
  };

  const handleComment = async (postId: string) => {
    const text = (commentDrafts[postId] || "").trim();
    if (!text) return;
    try {
      await fetch(`/api/community/${postId}/comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text, text }),
      });
      setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
      await loadPosts();
    } catch {}
  };

  const totalLikes = posts.reduce(
    (acc, p) => acc + ((p.likesCount ?? p._count?.likes ?? (Array.isArray(p.likes) ? p.likes.length : 0)) || 0),
    0
  );
  const totalComments = posts.reduce(
    (acc, p) => acc + ((p.commentsCount ?? p._count?.comments ?? (Array.isArray(p.comments) ? p.comments.length : 0)) || 0),
    0
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#171a1e] p-4">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#E50914] font-semibold">
            Communauté Netfcouture
          </p>
          <h4 className="text-lg font-bold text-white">Fil des créations</h4>
          <p className="text-xs text-neutral-400">
            {posts.length} créations • {totalLikes} likes • {totalComments} commentaires
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="px-4 py-2 rounded-lg bg-[#E50914] hover:bg-[#c40812] text-xs sm:text-sm font-semibold text-white transition cursor-pointer"
        >
          {showForm ? "Fermer" : "+ Nouvelle publication"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreatePost} className="rounded-xl border border-white/10 bg-[#14171a] p-4 space-y-3">
          <input
            type="text"
            placeholder="Titre de votre création..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg bg-black/50 border border-white/15 px-3 py-2 text-sm text-white"
          />
          <textarea
            rows={3}
            placeholder="Partagez votre tissu, ajustements ou retours..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full rounded-lg bg-black/50 border border-white/15 px-3 py-2 text-sm text-white"
          />
          <input
            type="url"
            placeholder="URL photo (optionnel)"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full rounded-lg bg-black/50 border border-white/15 px-3 py-2 text-sm text-white"
          />
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-lg bg-[#E50914] disabled:opacity-50 text-xs sm:text-sm font-semibold text-white cursor-pointer"
          >
            {submitting ? "Publication..." : "Publier"}
          </button>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher une création, un tissu, une couturière..."
          className="flex-1 min-w-[220px] rounded-lg bg-[#171a1e] border border-white/10 px-3.5 py-2 text-sm text-white"
        />
        <div className="flex rounded-lg overflow-hidden border border-white/10">
          <button
            type="button"
            onClick={() => setSort("recent")}
            className={`px-3 py-2 text-xs font-semibold cursor-pointer ${sort === "recent" ? "bg-[#E50914] text-white" : "bg-[#171a1e] text-neutral-300"}`}
          >
            Récents
          </button>
          <button
            type="button"
            onClick={() => setSort("popular")}
            className={`px-3 py-2 text-xs font-semibold cursor-pointer ${sort === "popular" ? "bg-[#E50914] text-white" : "bg-[#171a1e] text-neutral-300"}`}
          >
            Populaires
          </button>
        </div>
      </div>

      {errorMsg && <p className="text-xs text-red-400">{errorMsg}</p>}
      {loading && <p className="text-xs text-neutral-400">Chargement des créations...</p>}

      <div className="space-y-3">
        {visiblePosts.map((post, idx) => {
          const authorName = post.author?.name || post.user?.name || post.authorName || "Membre";
          const likesCount = post.likesCount ?? post._count?.likes ?? (Array.isArray(post.likes) ? post.likes.length : 0);
          const commentsCount = post.commentsCount ?? post._count?.comments ?? (Array.isArray(post.comments) ? post.comments.length : 0);
          const img = post.imageUrl || post.image || post.photoUrl;
          return (
            <article key={post.id || idx} className="rounded-xl border border-white/10 bg-[#171a1e] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#E50914] text-white text-xs font-bold flex items-center justify-center">
                    {String(authorName).charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{authorName}</p>
                    <p className="text-[11px] text-neutral-400">
                      {post.createdAt ? new Date(post.createdAt).toLocaleDateString("fr-FR") : "Communauté"}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-neutral-400">
                  {post.views ?? post.viewsCount ?? 0} vues
                </span>
              </div>

              {post.title && <h5 className="text-sm font-bold text-white">{post.title}</h5>}
              {(post.content || post.body || post.description) && (
                <p className="text-sm text-neutral-200 whitespace-pre-line">
                  {post.content || post.body || post.description}
                </p>
              )}
              {img && (
                <img
                  src={img}
                  alt={post.title || "Création communautaire"}
                  className="w-full max-h-96 object-cover rounded-lg border border-white/10"
                />
              )}

              <div className="flex items-center gap-4 pt-1 text-xs text-neutral-300">
                <button
                  type="button"
                  onClick={() => handleLike(post.id)}
                  className="hover:text-[#E50914] transition cursor-pointer"
                >
                  ♥ {likesCount} likes
                </button>
                <span>💬 {commentsCount} commentaires</span>
              </div>

              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={commentDrafts[post.id] || ""}
                  onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                  placeholder="Ajouter un commentaire..."
                  className="flex-1 rounded-lg bg-black/40 border border-white/10 px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => handleComment(post.id)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white cursor-pointer"
                >
                  Envoyer
                </button>
              </div>
            </article>
          );
        })}
        {!loading && visiblePosts.length === 0 && (
          <p className="text-sm text-neutral-400">Aucune publication pour le moment.</p>
        )}
      </div>
    </div>
  );
}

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

function collectDriveResources(video: any, series: any): Array<{ id: string; title: string; url: string; source: "video" | "series" }> {
  const out: Array<{ id: string; title: string; url: string; source: "video" | "series" }> = [];
  const seen = new Set<string>();

  const pushUrl = (url: unknown, title: string, source: "video" | "series", idBase: string) => {
    const raw = String(url ?? "").trim();
    if (!raw) return;
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    lines.forEach((line, lineIdx) => {
      const pipeIdx = line.indexOf("|");
      let itemTitle = title;
      let candidate = line;
      if (pipeIdx > -1) {
        const left = line.slice(0, pipeIdx).trim();
        const right = line.slice(pipeIdx + 1).trim();
        if (left) itemTitle = left;
        if (right) candidate = right;
      }
      const urls = candidate.match(/https?:\/\/[^\s,]+/gi) || [candidate];
      urls.forEach((u, uIdx) => {
        const clean = u.trim();
        if (!clean) return;
        const key = clean.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        const label = lines.length > 1 || urls.length > 1 ? `${itemTitle} (${lineIdx + 1}${urls.length > 1 ? "." + (uIdx + 1) : ""})` : itemTitle;
        out.push({ id: `${idBase}-${lineIdx}-${uIdx}`, title: label, url: clean, source });
      });
    });
  };

  const pushList = (list: unknown, source: "video" | "series", fallbackTitle: string) => {
    if (!Array.isArray(list)) return;
    list.forEach((item: any, idx: number) => {
      const url = item?.fileUrl ?? item?.url ?? item?.driveUrl ?? item?.patternUrl ?? item?.link ?? "";
      const title = String(item?.title ?? item?.name ?? fallbackTitle).trim() || fallbackTitle;
      pushUrl(url, title, source, `${source}-p-${idx}-${url}`);
    });
  };

  pushList(video?.patterns, "video", "Patron / Ressource vidéo");
  pushUrl(video?.patternPdfUrl ?? video?.patternUrl ?? video?.driveUrl ?? video?.patternDriveUrl, `Patron — ${video?.title ?? "Vidéo"}`, "video", `video-url-${video?.id ?? ""}`);

  pushList(series?.patterns, "series", "Patron / Ressource série");
  pushUrl(series?.patternPdfUrl ?? series?.patternUrl ?? series?.driveUrl ?? series?.patternDriveUrl, `Patron — ${series?.title ?? "Série"}`, "series", `series-url-${series?.id ?? ""}`);

  return out;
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
  const [planEntitlements, setPlanEntitlements] = useState<PlanEntitlements>({
    isAuthenticated: false,
    isActiveSub: false,
    canWatchVideos: false,
    canDownloadPatterns: false,
    canAccessCommunity: false,
    adFree: false,
  });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return;
        const u = d?.user || d?.me || d || null;
        setPlanEntitlements(resolvePlanEntitlements(u));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const [activeModalTab, setActiveModalTab] = useState<"about" | "patterns" | "supplies" | "community">("about");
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
                setActiveModalTab("about");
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

      {selectedVideo && (() => {
        const currentCard = selectedVideo as HomeCardItem;
        const episodes =
          selectedVideo.seriesEpisodes && selectedVideo.seriesEpisodes.length > 0
            ? selectedVideo.seriesEpisodes
            : [selectedVideo];
        const seriesTitle =
          currentCard._seriesTitle ||
          selectedVideo.seriesTitle ||
          selectedVideo.title;
        const aboutText =
          currentCard._seriesDescription ||
          (selectedVideo as VideoItem & { description?: string }).description ||
          "Formation vidéo Netfcouture : suivez chaque leçon étape par étape, téléchargez les patrons PDF et partagez vos réalisations.";

        return (
          <div
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm overflow-y-auto p-3 sm:p-6"
            onClick={() => setSelectedVideo(null)}
          >
            <div
              className="max-w-7xl mx-auto bg-[#111315] border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-white/10 bg-[#0b0d0f]">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#E50914] font-semibold">
                    {selectedVideo.category || "Formation"} • {selectedVideo.level || "Tous niveaux"}
                  </p>
                  <h2 className="text-lg sm:text-2xl font-bold text-white mt-0.5">
                    {seriesTitle}
                  </h2>
                  <p className="text-xs text-neutral-400 mt-1">
                    Leçon active : <span className="text-neutral-200">{selectedVideo.title}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedVideo(null)}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sm text-white transition cursor-pointer shrink-0"
                >
                  Fermer
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 bg-black">
                <div className="lg:col-span-8 bg-black flex flex-col justify-center">
                  <div className="bg-black aspect-video w-full relative flex items-center justify-center">
                    {(() => {
                      if (!planEntitlements.canWatchVideos) {
                        return (
                          <div className="p-6 text-center space-y-3 max-w-md mx-auto">
                            <p className="text-xs uppercase tracking-wider text-[#E50914] font-semibold">
                              Option Vidéos &amp; Formations requise
                            </p>
                            <h3 className="text-lg font-bold text-white">
                              Abonnement actif requis pour visionner cette série
                            </h3>
                            <p className="text-xs text-neutral-300">
                              Activez l'option Vidéos &amp; Formations sur votre formule pour débloquer la lecture.
                            </p>
                            {typeof setPlanModalOpen === "function" && (
                              <button
                                type="button"
                                onClick={() => setPlanModalOpen(true)}
                                className="px-4 py-2 rounded-lg bg-[#E50914] hover:bg-[#c40812] text-sm font-semibold text-white cursor-pointer"
                              >
                                Choisir / Mettre à jour ma formule
                              </button>
                            )}
                          </div>
                        );
                      }
                      const streamSrc = getCloudflareStreamIframeUrl(selectedVideo.videoUrl);
                      if (streamSrc) {
                        return (
                          <iframe
                            src={streamSrc}
                            title={selectedVideo.title}
                            className="w-full h-full border-0"
                            allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                            allowFullScreen
                          />
                        );
                      }
                      return (
                        <video
                          src={selectedVideo.videoUrl}
                          controls
                          autoPlay
                          className="w-full h-full object-contain"
                        />
                      );
                    })()}
                  </div>
                </div>

                <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#14171a] flex flex-col max-h-[520px]">
                  <div className="px-4 py-3.5 border-b border-white/10">
                    <h3 className="text-sm font-bold text-white">
                      {episodes.length} {episodes.length > 1 ? "Épisodes" : "Épisode"}
                    </h3>
                    <p className="text-[11px] text-neutral-400">
                      Sélectionnez une leçon pour lancer la lecture
                    </p>
                  </div>

                  <div className="divide-y divide-white/5 overflow-y-auto flex-1">
                    {episodes.map((ep, idx) => {
                      const active = ep.id === selectedVideo.id;
                      const epDuration = (ep as VideoItem & { duration?: string }).duration;
                      return (
                        <button
                          key={ep.id || idx}
                          type="button"
                          onClick={() =>
                            setSelectedVideo((prev) => ({
      ...ep,
      seriesTitle: prev?.seriesTitle ?? (ep as VideoItem).seriesTitle,
      seriesEpisodes: episodes,
      patterns: ep.patterns ?? prev?.patterns,
      supplies: ep.supplies ?? prev?.supplies,
    } as VideoItem))
                          }
                          className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition cursor-pointer ${
                            active
                              ? "bg-white/10 border-l-4 border-l-[#E50914] text-white"
                              : "hover:bg-white/5 text-neutral-300"
                          }`}
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <span className="text-xs font-semibold text-neutral-400 pt-0.5 shrink-0">
                              {idx + 1}.
                            </span>
                            <span className="text-xs sm:text-sm font-medium leading-snug break-words">
                              {ep.title}
                            </span>
                          </div>
                          {epDuration ? (
                            <span className="text-[11px] text-neutral-400 shrink-0 tabular-nums">
                              {epDuration}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </aside>
              </div>

              <div className="bg-[#111315] border-t border-white/10">
                <div className="flex flex-wrap gap-2 px-5 sm:px-6 pt-4 border-b border-white/10 bg-[#0e1013]">
                  {[
                    { id: "about", label: "À propos" },
                    { id: "patterns", label: `Patrons et Ressources (${collectDriveResources(selectedVideo, (selectedVideo as any)?.series ?? null).length})` },
                    { id: "community", label: "Communauté" },
                  ].map((tab) => {
                    const isActive = activeModalTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveModalTab(tab.id as "about" | "patterns" | "supplies" | "community")}
                        className={`px-4 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition cursor-pointer ${
                          isActive
                            ? "border-[#E50914] text-white"
                            : "border-transparent text-neutral-400 hover:text-neutral-200"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="p-5 sm:p-6">
                  {activeModalTab === "about" && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      <div className="lg:col-span-8 space-y-3">
                        <h3 className="text-base font-bold text-white">
                          {currentCard._isSeriesCard ? "À propos de la série" : "À propos de la vidéo"}
                        </h3>
                        <p className="text-sm text-neutral-200 leading-relaxed whitespace-pre-line">
                          {currentCard._isSeriesCard
                            ? (currentCard._seriesDescription ||
                                (selectedVideo as VideoItem & { seriesDescription?: string }).seriesDescription ||
                                (selectedVideo as VideoItem & { description?: string }).description ||
                                ((selectedVideo as any)?.description || (selectedVideo as any)?.series?.description || "Description de la série non renseignée dans l'administration."))
                            : ((selectedVideo as VideoItem & { description?: string }).description ||
                                "Vidéo hors série — aucune description renseignée.")}
                        </p>
                      </div>
                      <div className="lg:col-span-4 bg-[#171a1e] border border-white/10 rounded-xl p-4 h-fit space-y-2">
                        <h4 className="text-xs uppercase tracking-wider text-neutral-400 font-semibold">
                          Détails de la formation
                        </h4>
                        <p className="text-sm text-white font-medium">{seriesTitle}</p>
                        <p className="text-xs text-neutral-400">
                          {episodes.length} épisode(s) • {(selectedVideo.patterns || []).length} patron(s) / ressource(s)
                        </p>
                      </div>
                    </div>
                  )}

                  {activeModalTab === "patterns" && (() => {
                    if (!planEntitlements.canDownloadPatterns) {
                      return (
                        <div className="rounded-xl border border-[#E50914]/40 bg-[#171a1e] p-5 space-y-3">
                          <p className="text-xs uppercase tracking-wider text-[#E50914] font-semibold">Option Patrons &amp; Ressources PDF requise</p>
                          <h4 className="text-base font-bold text-white">Téléchargement réservé aux membres avec l'option Patrons &amp; Ressources PDF</h4>
                          <p className="text-sm text-neutral-300">Ajoutez cette option à votre abonnement pour accéder aux patrons et fiches techniques.</p>
                          <div className="flex flex-wrap gap-3 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedVideo(null);
                                if (typeof setPlanModalOpen === "function") {
                                  setPlanModalOpen(true);
                                } else {
                                  const el = document.querySelector("[data-checkout-trigger], #plans, #abonnement");
                                  if (el instanceof HTMLElement) {
                                    el.click();
                                    el.scrollIntoView({ behavior: "smooth" });
                                  } else {
                                    window.location.href = "/#plans";
                                  }
                                }
                              }}
                              className="px-4 py-2 rounded-lg bg-[#E50914] hover:bg-[#c40812] text-sm font-semibold text-white transition cursor-pointer"
                            >
                              Mettre à jour mon plan / Ajouter l'option Patrons &amp; Ressources PDF
                            </button>
                          </div>
                        </div>
                      );
                    }
                    const anyVid = selectedVideo as VideoItem & {
                      resources?: Array<{ id?: string; title?: string; name?: string; fileUrl?: string; url?: string }>;
                      downloads?: Array<{ id?: string; title?: string; name?: string; fileUrl?: string; url?: string }>;
                    };
                    const patterns = selectedVideo.patterns || [];
                    const extraRes = [...(anyVid.resources || []), ...(anyVid.downloads || [])];
                    const seenUrls = new Set(patterns.map((pt) => pt.fileUrl));
                    const merged = [
                      ...patterns.map((pt: { id: string; title: string; fileUrl: string }) => ({ id: pt.id, title: pt.title, fileUrl: pt.fileUrl })),
                      ...extraRes
                        .map((r, idx) => ({
                          id: r.id || `res-${idx}`,
                          title: r.title || r.name || `Ressource ${idx + 1}`,
                          fileUrl: r.fileUrl || r.url || "#",
                        }))
                        .filter((r) => !seenUrls.has(r.fileUrl)),
                    ];
                    return (
                      <div className="space-y-3">
                        <h3 className="text-base font-bold text-white">Patrons et Ressources</h3>
                        {merged.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {merged.map((item) => (
                              <a
                                key={item.id}
                                href={item.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="px-4 py-3 rounded-lg bg-[#171a1e] border border-white/10 hover:border-[#E50914] text-sm text-neutral-100 transition"
                              >
                                {item.title}
                              </a>
                            ))}
                          </div>
                        ) : (
                          (() => {
    const driveResourcesFallback = collectDriveResources(selectedVideo, (selectedVideo as any)?.series ?? null);
    if (driveResourcesFallback.length === 0) {
      return <p className="text-sm text-neutral-400">Aucun patron ou ressource associé à cet élément.</p>;
    }
    return (
      <div className="space-y-2">
        {driveResourcesFallback.map((res) => (
          <div key={res.id} className="flex items-center justify-between gap-3 rounded-md border border-white/10 bg-white/5 px-3 py-2">
            <span className="text-sm text-white truncate">{res.title}</span>
            <a
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 rounded bg-[#E50914] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#f6121d]"
            >
              Télécharger / Ouvrir
            </a>
          </div>
        ))}
      </div>
    );
  })()
                        )}
                      </div>
                    );
                  })()}

                  {activeModalTab === "supplies" && (
                    <div className="space-y-3">
                      {(selectedVideo.supplies || []).length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {(selectedVideo.supplies || []).map((sup: any, i: number) => (
                            <span
                              key={sup?.id || i}
                              className="px-3.5 py-2 rounded-lg bg-[#171a1e] border border-white/10 text-xs sm:text-sm text-neutral-200"
                            >
                              {typeof sup === "string"
                                ? sup
                                : (sup?.name || sup?.title || sup?.label || "Fourniture")}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-neutral-400">Aucune fourniture renseignée pour cet élément.</p>
                      )}
                    </div>
                  )}

                  {activeModalTab === "community" && (
                    <ModalCommunityFeed
                      videoId={selectedVideo.id}
                      currentUser={null}
                      onOpenCheckout={() => setPlanModalOpen(true)}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    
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


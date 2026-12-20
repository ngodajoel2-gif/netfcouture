'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Lock,
  Sparkles,
  Heart,
  MessageCircle,
  Eye,
  Plus,
  X,
  Upload,
  Trash2,
  Search,
  Flame,
  Clock,
  Scissors,
  Send,
} from 'lucide-react';

interface CommunityComment {
  id: string;
  content: string;
  createdAt: string;
  user?: { id: string; name?: string | null };
}

interface CommunityPost {
  id: string;
  title: string;
  description?: string | null;
  imageUrl: string;
  fabricUsed?: string | null;
  viewsCount: number;
  likesCount: number;
  createdAt: string;
  user?: { id: string; name?: string | null };
  comments?: CommunityComment[];
  _count?: { likes: number; comments: number };
}

interface CommunityFeedTabProps {
  isLoggedIn?: boolean;
  hasActivePlan?: boolean;
  hasCommunityAccess?: boolean;
  currentUserName?: string | null;
  onRequireAuth?: () => void;
  onUpgradePlan?: () => void;
  onCreatePlan?: () => void;
}

async function compressImageFile(file: File, maxSide = 1280, quality = 0.82): Promise<File> {
  if (typeof window === 'undefined') return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob: Blob | null = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
  );
  if (!blob) return file;

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'creation';
  return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
}

function formatRelativeDate(iso: string) {
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `il y a ${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `il y a ${diffMin} min`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `il y a ${diffH} h`;
  const diffD = Math.floor(diffH / 24);
  return `il y a ${diffD} j`;
}

export default function CommunityFeedTab({
  isLoggedIn,
  hasActivePlan = false,
  hasCommunityAccess = false,
  currentUserName,
  onRequireAuth,
  onUpgradePlan,
  onCreatePlan,
}: CommunityFeedTabProps) {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'recent' | 'popular'>('recent');
  const [query, setQuery] = useState('');
  const [showComposer, setShowComposer] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', imageUrl: '', fabricUsed: '', description: '' });
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [activePost, setActivePost] = useState<CommunityPost | null>(null);

  async function loadFeed() {
    setLoading(true);
    try {
      const res = await fetch('/api/community', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setPosts(Array.isArray(data?.posts) ? data.posts : []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadFeed();
  }, []);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = posts.filter((p) => {
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.fabricUsed || '').toLowerCase().includes(q) ||
        (p.user?.name || '').toLowerCase().includes(q)
      );
    });
    return sortBy === 'popular'
      ? [...list].sort((a, b) => b.likesCount - a.likesCount || b.viewsCount - a.viewsCount)
      : [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [posts, query, sortBy]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isLoggedIn) {
      onRequireAuth?.();
      return;
    }
    setUploading(true);
    setFeedback(null);
    try {
      const compressed = await compressImageFile(file);
      const fd = new FormData();
      fd.append('file', compressed);
      const res = await fetch('/api/community/upload', {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data?.imageUrl) {
        setFeedback(data?.error || 'Impossible de televerser la photo.');
      } else {
        setForm((prev) => ({ ...prev, imageUrl: data.imageUrl }));
      }
    } catch {
      setFeedback('Erreur lors du traitement de la photo.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoggedIn) {
      onRequireAuth?.();
      return;
    }
    if (!form.imageUrl) {
      setFeedback('Ajoutez une photo de votre creation avant de publier.');
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data?.error || 'Erreur lors de la publication.');
      } else {
        setForm({ title: '', imageUrl: '', fabricUsed: '', description: '' });
        setShowComposer(false);
        setFeedback('Votre creation est en ligne dans le fil de la communaute !');
        await loadFeed();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleLike(postId: string) {
    if (!isLoggedIn) {
      onRequireAuth?.();
      return;
    }
    const res = await fetch(`/api/community/${postId}/like`, {
      method: 'POST',
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      setLikedIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, likesCount: data.likesCount } : p))
      );
      setActivePost((prev) =>
        prev && prev.id === postId ? { ...prev, likesCount: data.likesCount } : prev
      );
    }
  }

  async function handleOpenPost(post: CommunityPost) {
    setActivePost(post);
    setExpandedComments((prev) => ({ ...prev, [post.id]: true }));
    const res = await fetch(`/api/community/${post.id}/view`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      if (typeof data?.viewsCount === 'number') {
        setPosts((prev) =>
          prev.map((p) => (p.id === post.id ? { ...p, viewsCount: data.viewsCount } : p))
        );
        setActivePost((prev) =>
          prev && prev.id === post.id ? { ...prev, viewsCount: data.viewsCount } : prev
        );
      }
    }
  }

  async function handleAddComment(e: React.FormEvent, postId: string) {
    e.preventDefault();
    if (!isLoggedIn) {
      onRequireAuth?.();
      return;
    }
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;

    const res = await fetch(`/api/community/${postId}/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ content: text }),
    });
    if (res.ok) {
      const data = await res.json();
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      setExpandedComments((prev) => ({ ...prev, [postId]: true }));
      const applyUpdate = (p: CommunityPost): CommunityPost => ({
        ...p,
        comments: [data.comment, ...(p.comments || [])],
        _count: {
          likes: p._count?.likes ?? p.likesCount,
          comments: (p._count?.comments ?? (p.comments?.length || 0)) + 1,
        },
      });
      setPosts((prev) => prev.map((p) => (p.id === postId ? applyUpdate(p) : p)));
      setActivePost((prev) => (prev && prev.id === postId ? applyUpdate(prev) : prev));
    }
  }

  const totalLikes = posts.reduce((acc, p) => acc + (p.likesCount || 0), 0);
  const totalComments = posts.reduce(
    (acc, p) => acc + (p._count?.comments ?? p.comments?.length ?? 0),
    0
  );

  if (!hasCommunityAccess) {
    return (
      <section id="community-feed-section" className="max-w-4xl mx-auto px-4 py-12">
        <div className="bg-[#141414] border border-white/10 rounded-2xl p-8 md:p-12 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#E50914]/15 border border-[#E50914]/40 flex items-center justify-center">
            <Lock className="w-7 h-7 text-[#E50914]" />
          </div>

          <div className="space-y-2 max-w-xl mx-auto">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#E50914]">
              <Sparkles className="w-3.5 h-3.5" />
              Espace réservé aux membres
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-white">
              Rejoignez la Communauté Netfcouture
            </h2>
            <p className="text-sm text-neutral-300 leading-relaxed">
              {hasActivePlan
                ? "Votre abonnement actuel n'inclut pas encore l'accès à l'espace Communauté. Ajoutez l'option Communauté à votre plan pour partager vos créations, aimer et commenter."
                : "Cet espace est réservé aux membres abonnés. Créez votre plan en incluant la Communauté pour publier vos créations et échanger avec les autres passionnées."}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            {hasActivePlan ? (
              <button
                type="button"
                onClick={() => onUpgradePlan?.()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#E50914] hover:bg-[#b80710] text-white px-6 py-3 rounded-lg text-sm font-bold transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Ajouter Communauté à mon plan
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onCreatePlan?.()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#E50914] hover:bg-[#b80710] text-white px-6 py-3 rounded-lg text-sm font-bold transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Créer un plan avec Communauté
                </button>
                {!isLoggedIn && (
                  <button
                    type="button"
                    onClick={() => onRequireAuth?.()}
                    className="w-full sm:w-auto px-6 py-3 rounded-lg border border-white/25 hover:border-white text-sm font-semibold text-white transition cursor-pointer"
                  >
                    Se connecter / S&apos;inscrire
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="community-feed-section" className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      {/* En-tete du fil communautaire */}
      <div className="bg-[#141414] border border-white/10 rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#E50914]">
            <Scissors className="w-3.5 h-3.5" />
            Communaute Netfcouture
          </div>
          <h2 className="text-2xl font-black text-white">Fil des creations</h2>
          <p className="text-xs text-neutral-400">
            {posts.length} creations · {totalLikes} likes · {totalComments} commentaires
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isLoggedIn) {
              onRequireAuth?.();
              return;
            }
            setShowComposer((v) => !v);
          }}
          className="inline-flex items-center justify-center gap-2 bg-[#E50914] hover:bg-[#b80710] text-white px-5 py-2.5 rounded-lg text-sm font-bold transition"
        >
          {showComposer ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showComposer ? 'Fermer' : 'Nouvelle publication'}
        </button>
      </div>

      {feedback && (
        <div className="bg-[#E50914]/15 border border-[#E50914]/40 text-white px-4 py-3 rounded-xl text-sm">
          {feedback}
        </div>
      )}

      {/* Compositeur */}
      {showComposer && (
        <form
          onSubmit={handleCreatePost}
          className="bg-[#141414] border border-white/15 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              Publier en tant que {currentUserName || 'Membre'}
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              required
              placeholder="Titre de la creation (ex: Robe portefeuille en satin)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="bg-black border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-neutral-500"
            />
            <input
              placeholder="Tissu, patron ou astuce (optionnel)"
              value={form.fabricUsed}
              onChange={(e) => setForm({ ...form, fabricUsed: e.target.value })}
              className="bg-black border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-neutral-500"
            />
          </div>

          {form.imageUrl ? (
            <div className="relative inline-block">
              <img
                src={form.imageUrl}
                alt="Apercu"
                className="max-h-64 rounded-xl object-cover border border-white/15"
              />
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                className="absolute top-2 right-2 bg-black/80 hover:bg-[#E50914] text-white p-2 rounded-lg"
                title="Retirer la photo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center gap-2 border border-dashed border-white/25 hover:border-[#E50914] bg-black/60 rounded-xl p-6 cursor-pointer transition">
              <Upload className="w-6 h-6 text-[#E50914]" />
              <span className="text-sm font-semibold text-white">
                {uploading ? 'Televersement vers le cloud...' : 'Importer une photo depuis votre appareil'}
              </span>
              <span className="text-xs text-neutral-400">JPG, PNG ou WebP · Compression automatique</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                onChange={handleFileUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
          )}

          <textarea
            rows={3}
            placeholder="Partagez vos ajustements, choix de fil, difficultes ou conseils aux autres couturieres..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full bg-black border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-neutral-500"
          />

          <button
            type="submit"
            disabled={submitting || uploading || !form.imageUrl}
            className="bg-[#E50914] hover:bg-[#b80710] disabled:opacity-50 text-white px-6 py-2.5 rounded-lg text-sm font-bold transition"
          >
            {submitting ? 'Publication...' : 'Publier dans le fil'}
          </button>
        </form>
      )}

      {/* Barre de recherche et tri */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une creation, un tissu, une couturiere..."
            className="w-full bg-[#141414] border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-neutral-500"
          />
        </div>
        <div className="inline-flex bg-[#141414] border border-white/10 rounded-lg p-1">
          <button
            type="button"
            onClick={() => setSortBy('recent')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition ${
              sortBy === 'recent' ? 'bg-[#E50914] text-white' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Recents
          </button>
          <button
            type="button"
            onClick={() => setSortBy('popular')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition ${
              sortBy === 'popular' ? 'bg-[#E50914] text-white' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Populaires
          </button>
        </div>
      </div>

      {/* Flux principal */}
      {loading ? (
        <p className="text-sm text-neutral-400 text-center py-10">Chargement du fil...</p>
      ) : filteredPosts.length === 0 ? (
        <div className="bg-[#141414] border border-dashed border-white/15 rounded-2xl p-10 text-center text-neutral-400 text-sm">
          Aucune publication ne correspond a votre recherche.
        </div>
      ) : (
        <div className="space-y-6">
          {filteredPosts.map((post) => {
            const comments = post.comments || [];
            const commentsCount = post._count?.comments ?? comments.length;
            const isExpanded = Boolean(expandedComments[post.id]);
            const isLiked = Boolean(likedIds[post.id]);

            return (
              <article
                key={post.id}
                className="bg-[#141414] border border-white/10 rounded-2xl overflow-hidden"
              >
                {/* Header auteur */}
                <div className="px-5 py-3.5 flex items-center justify-between border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#E50914] text-white font-black text-sm flex items-center justify-center">
                      {(post.user?.name || 'M').slice(0, 1).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{post.user?.name || 'Couturiere'}</p>
                      <p className="text-[11px] text-neutral-400">
                        {formatRelativeDate(post.createdAt)}
                        {post.fabricUsed ? ` · ${post.fabricUsed}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-neutral-400">
                    <Eye className="w-3.5 h-3.5" />
                    {post.viewsCount}
                  </span>
                </div>

                {/* Titre + description */}
                <div className="px-5 py-3 space-y-1">
                  <h3 className="text-base font-bold text-white">{post.title}</h3>
                  {post.description && (
                    <p className="text-sm text-neutral-300 whitespace-pre-line">{post.description}</p>
                  )}
                </div>

                {/* Image */}
                <button
                  type="button"
                  onClick={() => handleOpenPost(post)}
                  className="w-full bg-black block overflow-hidden"
                >
                  <img
                    src={post.imageUrl}
                    alt={post.title}
                    className="w-full max-h-[540px] object-cover hover:scale-[1.01] transition duration-300"
                  />
                </button>

                {/* Barre d'actions */}
                <div className="px-5 py-3 border-t border-white/10 flex items-center gap-5 text-sm">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(post.id)}
                    className={`inline-flex items-center gap-1.5 font-semibold transition ${
                      isLiked ? 'text-[#E50914]' : 'text-neutral-200 hover:text-[#E50914]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#E50914] text-[#E50914]' : ''}`} />
                    <span>{post.likesCount} J&apos;aime</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                    }
                    className="inline-flex items-center gap-1.5 text-neutral-200 hover:text-white font-semibold transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{commentsCount} Commentaires</span>
                  </button>
                </div>

                {/* Commentaires */}
                <div className="px-5 pb-4 pt-2 border-t border-white/10 space-y-3">
                  <form onSubmit={(e) => handleAddComment(e, post.id)} className="flex gap-2">
                    <input
                      value={commentInputs[post.id] || ''}
                      onChange={(e) =>
                        setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      placeholder="Ecrire un commentaire encourageant..."
                      className="flex-1 bg-black border border-white/15 rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 bg-[#E50914] hover:bg-[#b80710] text-white px-3.5 py-2 rounded-lg text-xs font-bold transition"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Publier
                    </button>
                  </form>

                  {comments.length > 0 && (
                    <div className="space-y-2">
                      {(isExpanded ? comments : comments.slice(0, 2)).map((c) => (
                        <div
                          key={c.id}
                          className="bg-black/60 border border-white/5 rounded-lg px-3 py-2 text-xs"
                        >
                          <div className="flex items-center justify-between text-neutral-400 mb-0.5">
                            <span className="font-bold text-white">{c.user?.name || 'Membre'}</span>
                            <span className="text-[10px]">{formatRelativeDate(c.createdAt)}</span>
                          </div>
                          <p className="text-neutral-200">{c.content}</p>
                        </div>
                      ))}
                      {comments.length > 2 && !isExpanded && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedComments((prev) => ({ ...prev, [post.id]: true }))
                          }
                          className="text-xs text-[#E50914] hover:underline font-semibold"
                        >
                          Voir les {comments.length - 2} autres commentaires
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modale plein ecran */}
      {activePost && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setActivePost(null)}
        >
          <div
            className="bg-[#141414] border border-white/15 rounded-2xl max-w-3xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div>
                <h4 className="text-sm font-bold text-white">{activePost.title}</h4>
                <p className="text-xs text-neutral-400">
                  Par {activePost.user?.name || 'Couturiere'} · {activePost.viewsCount} vues
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-[#E50914] text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={activePost.imageUrl}
              alt={activePost.title}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
          </div>
        </div>
      )}
    </section>
  );
}
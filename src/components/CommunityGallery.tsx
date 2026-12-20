'use client';

import React, { useEffect, useState } from 'react';
import { Heart, MessageCircle, Eye, Plus, X, Sparkles } from 'lucide-react';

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

interface CommunityGalleryProps {
  videoId?: string | null;
  isLoggedIn?: boolean;
  onRequireAuth?: () => void;
}

export default function CommunityGallery({ videoId, isLoggedIn, onRequireAuth }: CommunityGalleryProps) {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', imageUrl: '', fabricUsed: '', description: '' });
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  async function fetchPosts() {
    setLoading(true);
    try {
      const qs = videoId ? `?videoId=${encodeURIComponent(videoId)}` : '';
      const res = await fetch(`/api/community${qs}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setPosts(Array.isArray(data?.posts) ? data.posts : []);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPosts();
  }, [videoId]);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoggedIn) {
      onRequireAuth?.();
      return;
    }
    setSubmitting(true);
    setMsg(null);
    try {
      const res = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ...form, videoId: videoId || null }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data?.error || 'Erreur lors de la publication.');
      } else {
        setForm({ title: '', imageUrl: '', fabricUsed: '', description: '' });
        setShowForm(false);
        setMsg('Creation publiee avec succes !');
        fetchPosts();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLike(postId: string) {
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
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, likesCount: data.likesCount } : p))
      );
    }
  }

  async function handleView(postId: string) {
    const res = await fetch(`/api/community/${postId}/view`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      if (typeof data?.viewsCount === 'number') {
        setPosts((prev) =>
          prev.map((p) => (p.id === postId ? { ...p, viewsCount: data.viewsCount } : p))
        );
      }
    }
  }

  async function handleComment(e: React.FormEvent, postId: string) {
    e.preventDefault();
    if (!isLoggedIn) {
      onRequireAuth?.();
      return;
    }
    if (!commentText.trim()) return;
    const res = await fetch(`/api/community/${postId}/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ content: commentText.trim() }),
    });
    if (res.ok) {
      const data = await res.json();
      setCommentText('');
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: [data.comment, ...(p.comments || [])],
                _count: {
                  likes: p._count?.likes ?? p.likesCount,
                  comments: (p._count?.comments ?? (p.comments?.length || 0)) + 1,
                },
              }
            : p
        )
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#E50914]" />
            Galerie de la communaute
          </h3>
          <p className="text-xs text-neutral-400">
            Partagez vos creations terminees, aimez vos favorites et participez au concours mensuel.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!isLoggedIn) {
              onRequireAuth?.();
              return;
            }
            setShowForm((v) => !v);
          }}
          className="inline-flex items-center gap-2 bg-[#E50914] hover:bg-[#b80710] text-white px-4 py-2 rounded-md text-xs font-bold transition"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Fermer' : 'Partager ma creation'}
        </button>
      </div>

      {msg && (
        <div className="bg-[#E50914]/15 border border-[#E50914]/40 text-white px-4 py-2 rounded-md text-xs">
          {msg}
        </div>
      )}

      {showForm && (
        <form onSubmit={handlePublish} className="bg-[#141414] border border-white/10 rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              required
              placeholder="Titre de votre creation (ex: Veste tailleur en lin)"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm text-white placeholder-neutral-500"
            />
            <input
              required
              type="url"
              placeholder="URL de la photo (https://...)"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm text-white placeholder-neutral-500"
            />
          </div>
          <input
            placeholder="Tissu / materiel utilise (optionnel)"
            value={form.fabricUsed}
            onChange={(e) => setForm({ ...form, fabricUsed: e.target.value })}
            className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm text-white placeholder-neutral-500"
          />
          <textarea
            rows={2}
            placeholder="Racontez votre realisation ou astuce couture..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm text-white placeholder-neutral-500"
          />
          <button
            type="submit"
            disabled={submitting}
            className="bg-[#E50914] hover:bg-[#b80710] disabled:opacity-50 text-white px-5 py-2 rounded-md text-xs font-bold transition"
          >
            {submitting ? 'Publication...' : 'Publier dans la galerie'}
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-neutral-400">Chargement des creations...</p>
      ) : posts.length === 0 ? (
        <div className="border border-dashed border-white/15 rounded-xl p-8 text-center text-neutral-400 text-sm">
          Aucune creation pour le moment. Soyez le premier membre a partager votre realisation !
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {posts.map((post) => {
            const commentsCount = post._count?.comments ?? post.comments?.length ?? 0;
            const isOpen = openCommentsId === post.id;
            return (
              <div
                key={post.id}
                className="bg-[#141414] border border-white/10 rounded-xl overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => handleView(post.id)}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-black group text-left"
                >
                  <img
                    src={post.imageUrl}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </button>
                <div className="p-4 flex-1 flex flex-col gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-white">{post.title}</h4>
                    <p className="text-xs text-neutral-400">
                      Par <span className="text-neutral-200">{post.user?.name || 'Membre'}</span>
                      {post.fabricUsed ? ` · ${post.fabricUsed}` : ''}
                    </p>
                  </div>
                  {post.description && (
                    <p className="text-xs text-neutral-300 line-clamp-2">{post.description}</p>
                  )}

                  <div className="mt-auto pt-3 border-t border-white/10 flex items-center justify-between text-xs text-neutral-300">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleLike(post.id)}
                        className="inline-flex items-center gap-1 hover:text-[#E50914] transition"
                      >
                        <Heart className="w-3.5 h-3.5 text-[#E50914]" />
                        <span>{post.likesCount}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenCommentsId(isOpen ? null : post.id);
                          if (!isOpen) handleView(post.id);
                        }}
                        className="inline-flex items-center gap-1 hover:text-white transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{commentsCount}</span>
                      </button>
                    </div>
                    <span className="inline-flex items-center gap-1 text-neutral-400">
                      <Eye className="w-3.5 h-3.5" />
                      {post.viewsCount}
                    </span>
                  </div>

                  {isOpen && (
                    <div className="pt-3 border-t border-white/10 space-y-2">
                      <form onSubmit={(e) => handleComment(e, post.id)} className="flex gap-2">
                        <input
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Ajouter un commentaire..."
                          className="flex-1 bg-black border border-white/15 rounded px-2.5 py-1.5 text-xs text-white"
                        />
                        <button
                          type="submit"
                          className="bg-[#E50914] hover:bg-[#b80710] px-3 py-1.5 rounded text-xs font-bold text-white"
                        >
                          Envoyer
                        </button>
                      </form>
                      <div className="max-h-32 overflow-y-auto space-y-1.5">
                        {(post.comments || []).length === 0 ? (
                          <p className="text-[11px] text-neutral-500">Aucun commentaire.</p>
                        ) : (
                          (post.comments || []).map((c) => (
                            <div key={c.id} className="bg-black/50 rounded px-2.5 py-1.5 text-[11px]">
                              <span className="font-semibold text-neutral-200">{c.user?.name || 'Membre'} : </span>
                              <span className="text-neutral-300">{c.content}</span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
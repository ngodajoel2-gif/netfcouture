'use client';

import React, { useEffect, useState } from 'react';
import {
  Lock,
  Sparkles, Heart, MessageCircle, Eye, Plus, X, Upload, Trash2 } from 'lucide-react';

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
  videoId: string | null;
  isLoggedIn?: boolean;
  hasActivePlan?: boolean;
  hasCommunityAccess?: boolean;
  onRequireAuth?: () => void;
  onUpgradePlan?: () => void;
  onCreatePlan?: () => void;
}

async function compressImageFile(file: File, maxSide = 1200, quality = 0.82): Promise<File> {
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

export default function CommunityGallery({
  videoId,
  isLoggedIn,
  hasActivePlan = false,
  hasCommunityAccess = false,
  onRequireAuth,
  onUpgradePlan,
  onCreatePlan,
}: CommunityGalleryProps) {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', imageUrl: '', fabricUsed: '', description: '' });
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  async function fetchPosts() {
    if (!hasCommunityAccess) { setPosts([]); return; }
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

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (!hasCommunityAccess) { if (!isLoggedIn) onRequireAuth?.(); else if (hasActivePlan) onUpgradePlan?.(); else onCreatePlan?.(); return; }
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isLoggedIn) {
      onRequireAuth?.();
      return;
    }

    setUploading(true);
    setMsg(null);
    try {
      const prepared = await compressImageFile(file);
      const fd = new FormData();
      fd.append('file', prepared);
      const res = await fetch('/api/community/upload', {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data?.imageUrl) {
        setMsg(data?.error || 'Impossible de televerser la photo.');
      } else {
        setForm((prev) => ({ ...prev, imageUrl: data.imageUrl }));
      }
    } catch {
      setMsg('Erreur lors de la preparation de la photo.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handlePublish(e: React.FormEvent) {
    if (!hasCommunityAccess) { if (!isLoggedIn) onRequireAuth?.(); else if (hasActivePlan) onUpgradePlan?.(); else onCreatePlan?.(); return; }
    e.preventDefault();
    if (!isLoggedIn) {
      onRequireAuth?.();
      return;
    }
    if (!form.imageUrl) {
      setMsg('Veuillez choisir et televerser une photo de votre creation.');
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

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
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
        {hasCommunityAccess && (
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
        )}
      </div>

      {!hasCommunityAccess ? (
        <div className="bg-[#141414] border border-white/15 rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#E50914]/15 border border-[#E50914]/40 flex items-center justify-center">
            <Lock className="w-6 h-6 text-[#E50914]" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E50914]">Espace communaute reserve</p>
            <h4 className="text-xl font-black text-white">Acces reserve aux membres Communaute</h4>
            <p className="text-sm text-neutral-300">
              {hasActivePlan
                ? "Votre abonnement actuel n'inclut pas l'option Communaute. Ajoutez-la a votre plan pour consulter et publier les creations."
                : "Les publications, photos et discussions de la galerie sont reservees aux membres disposant d'un plan avec Communaute."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {hasActivePlan ? (
              <button
                type="button"
                onClick={() => onUpgradePlan?.()}
                className="inline-flex items-center gap-2 bg-[#E50914] hover:bg-[#b80710] text-white px-5 py-2.5 rounded-lg text-xs font-bold cursor-pointer"
              >
                <Sparkles className="w-4 h-4" /> Ajouter Communaute a mon plan
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onCreatePlan?.()}
                  className="inline-flex items-center gap-2 bg-[#E50914] hover:bg-[#b80710] text-white px-5 py-2.5 rounded-lg text-xs font-bold cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" /> Creer un plan avec Communaute
                </button>
                {!isLoggedIn && (
                  <button
                    type="button"
                    onClick={() => onRequireAuth?.()}
                    className="px-4 py-2.5 rounded-lg border border-white/25 text-xs font-semibold text-white cursor-pointer"
                  >
                    Se connecter / S'inscrire
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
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
                  placeholder="Tissu / materiel utilise (optionnel)"
                  value={form.fabricUsed}
                  onChange={(e) => setForm({ ...form, fabricUsed: e.target.value })}
                  className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm text-white placeholder-neutral-500"
                />
              </div>

              <div className="space-y-2">
                {form.imageUrl ? (
                  <div className="relative inline-block">
                    <img
                      src={form.imageUrl}
                      alt="Apercu de la creation"
                      className="h-44 w-auto rounded-lg object-cover border border-white/15"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                      className="absolute top-2 right-2 bg-black/80 hover:bg-[#E50914] text-white p-1.5 rounded-md transition"
                      title="Retirer la photo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-2 border border-dashed border-white/25 hover:border-[#E50914] bg-black/60 rounded-xl p-6 cursor-pointer transition">
                    <Upload className="w-6 h-6 text-[#E50914]" />
                    <span className="text-sm font-semibold text-white">
                      {uploading ? 'Envoi de la photo...' : 'Choisir une photo depuis votre appareil'}
                    </span>
                    <span className="text-xs text-neutral-400">JPG, PNG ou WebP · Compression automatique</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      capture="environment"
                      onChange={handleFileSelect}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <textarea
                rows={2}
                placeholder="Racontez votre realisation ou astuce couture..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full bg-black border border-white/15 rounded-md px-3 py-2 text-sm text-white placeholder-neutral-500"
              />
              <button
                type="submit"
                disabled={submitting || uploading || !form.imageUrl}
                className="bg-[#E50914] hover:bg-[#b80710] disabled:opacity-50 text-white px-5 py-2 rounded-md text-xs font-bold transition"
              >
                {submitting ? 'Publication...' : 'Publier dans la galerie'}
              </button>
            </form>
          )}

          {loading ? (
            <div className="text-sm text-neutral-400 py-6">Chargement de la galerie...</div>
          ) : posts.length === 0 ? (
            <div className="bg-[#141414] border border-white/10 rounded-xl p-6 text-center text-sm text-neutral-400">
              Aucune creation pour le moment. Soyez le premier membre a partager votre realisation !
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {posts.map((post) => {
                const likesCount = post._count?.likes ?? post.likesCount ?? 0;
                const commentsCount = post._count?.comments ?? (post.comments?.length || 0);
                const isOpen = expandedPostId === post.id;
                return (
                  <div key={post.id} className="bg-[#141414] border border-white/10 rounded-xl overflow-hidden flex flex-col">
                    {post.imageUrl && (
                      <img
                        src={post.imageUrl}
                        alt={post.title}
                        className="w-full h-48 object-cover border-b border-white/10"
                      />
                    )}
                    <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-white">{post.title}</h4>
                        <p className="text-xs text-neutral-400">
                          Par {post.user?.name || 'Membre' || 'Membre'}{post.fabricUsed ? ` · ${post.fabricUsed}` : ''}
                        </p>
                        {post.description && (
                          <p className="text-xs text-neutral-300 pt-1">{post.description}</p>
                        )}
                      </div>
                      <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-neutral-300">
                        <div className="flex items-center gap-3">
                          <button type="button" onClick={() => handleLike(post.id)} className="inline-flex items-center gap-1 hover:text-[#E50914] cursor-pointer">
                            <Heart className="w-3.5 h-3.5" /> {likesCount}
                          </button>
                          <button type="button" onClick={() => setExpandedPostId(isOpen ? null : post.id)} className="inline-flex items-center gap-1 hover:text-white cursor-pointer">
                            <MessageCircle className="w-3.5 h-3.5" /> {commentsCount}
                          </button>
                        </div>
                        <span className="inline-flex items-center gap-1 text-neutral-400">
                          <Eye className="w-3.5 h-3.5" /> {post.viewsCount ?? 0}
                        </span>
                      </div>
                      {isOpen && (
                        <div className="pt-2 space-y-2 border-t border-white/10">
                          <div className="flex gap-2">
                            <input
                              value={commentDrafts[post.id] || ''}
                              onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                              placeholder="Ajouter un commentaire..."
                              className="flex-1 bg-black border border-white/15 rounded px-2.5 py-1.5 text-xs text-white"
                            />
                            <button
                              type="button"
                              onClick={(e) => handleComment(e as unknown as React.FormEvent, post.id)}
                              className="bg-[#E50914] text-white px-3 py-1.5 rounded text-xs font-bold cursor-pointer"
                            >
                              OK
                            </button>
                          </div>
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {(post.comments || []).map((c) => (
                              <div key={c.id} className="text-xs bg-black/60 rounded px-2.5 py-1.5">
                                <span className="font-semibold text-white mr-1.5">{c.user?.name || 'Membre' || 'Membre'}:</span>
                                <span className="text-neutral-300">{c.content}</span>
                              </div>
                            ))}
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
      )}
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";

interface SupplyInput {
  name: string;
  quantity: string;
  shopifyUrl: string;
}

export default function AdminPage() {
  const [adminSecret, setAdminSecret] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("FORMATION");
  const [videoUrl, setVideoUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState(
    "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1200&q=80"
  );
  const [isFeatured, setIsFeatured] = useState(false);
  const [patternTitle, setPatternTitle] = useState("");
  const [patternPdfUrl, setPatternPdfUrl] = useState("");
  const [sizes, setSizes] = useState("34-46");
  const [supplies, setSupplies] = useState<SupplyInput[]>([
    { name: "Tissu laine vierge", quantity: "1.8 m", shopifyUrl: "" },
  ]);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function addSupplyRow() {
    setSupplies((prev) => [...prev, { name: "", quantity: "", shopifyUrl: "" }]);
  }

  function updateSupply(index: number, field: keyof SupplyInput, value: string) {
    setSupplies((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminSecret,
          title,
          description,
          category,
          videoUrl,
          thumbnailUrl,
          isFeatured,
          patternTitle,
          patternPdfUrl,
          sizes,
          supplies,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Impossible d'ajouter le contenu.");
      } else {
        setStatusMessage(`Publié avec succès : "${data.video.title}"`);
        setTitle("");
        setDescription("");
        setVideoUrl("");
        setPatternTitle("");
        setPatternPdfUrl("");
      }
    } catch {
      setErrorMessage("Erreur réseau pendant l'enregistrement.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0b0b0e] text-white px-6 py-10">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-amber-400 font-semibold">
              NETFCOUTURE STUDIO
            </p>
            <h1 className="text-2xl font-bold mt-1">Panneau Admin — Catalogue & Patrons</h1>
          </div>
          <Link
            href="/"
            className="text-sm px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 transition"
          >
            ← Retour au catalogue
          </Link>
        </div>

        {statusMessage && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-sm">
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 bg-white/[0.03] border border-white/10 rounded-2xl p-6">
          <div>
            <label className="block text-sm font-medium text-neutral-300 mb-1">
              Clé Admin (`ADMIN_SECRET` ou `JWT_SECRET`)
            </label>
            <input
              type="password"
              required
              value={adminSecret}
              onChange={(e) => setAdminSecret(e.target.value)}
              placeholder="Entre ta clé secrète configurée sur Railway"
              className="w-full rounded-lg bg-black/50 border border-white/15 px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1">
                Titre de la vidéo / formation
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Monter une poche passepoilée"
                className="w-full rounded-lg bg-black/50 border border-white/15 px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1">
                Catégorie
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg bg-black/50 border border-white/15 px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
              >
                <option value="FORMATION">FORMATION</option>
                <option value="EMISSION">EMISSION</option>
                <option value="CONCOURS">CONCOURS</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-300 mb-1">
              Description
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Détails techniques, niveaux et astuces de couture..."
              className="w-full rounded-lg bg-black/50 border border-white/15 px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1">
                URL de la vidéo (MP4 ou embed/stream)
              </label>
              <input
                type="url"
                required
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://.../video.mp4"
                className="w-full rounded-lg bg-black/50 border border-white/15 px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-300 mb-1">
                URL de la miniature (image)
              </label>
              <input
                type="url"
                required
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                className="w-full rounded-lg bg-black/50 border border-white/15 px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-neutral-200 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="rounded border-white/20"
            />
            Mettre en avant sur la bannière principale (Hero)
          </label>

          <div className="border-t border-white/10 pt-5 space-y-4">
            <h2 className="text-base font-semibold text-amber-400">Patron PDF associé (optionnel)</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                type="text"
                value={patternTitle}
                onChange={(e) => setPatternTitle(e.target.value)}
                placeholder="Nom du patron PDF"
                className="rounded-lg bg-black/50 border border-white/15 px-3.5 py-2.5 text-sm"
              />
              <input
                type="url"
                value={patternPdfUrl}
                onChange={(e) => setPatternPdfUrl(e.target.value)}
                placeholder="https://.../patron.pdf"
                className="rounded-lg bg-black/50 border border-white/15 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                value={sizes}
                onChange={(e) => setSizes(e.target.value)}
                placeholder="Tailles (ex. 34-46)"
                className="rounded-lg bg-black/50 border border-white/15 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="border-t border-white/10 pt-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-amber-400">Fournitures recommandées</h2>
              <button
                type="button"
                onClick={addSupplyRow}
                className="text-xs px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/15"
              >
                + Ajouter une fourniture
              </button>
            </div>

            {supplies.map((s, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={s.name}
                  onChange={(e) => updateSupply(idx, "name", e.target.value)}
                  placeholder="Ex. Fil assorti"
                  className="rounded-lg bg-black/50 border border-white/15 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={s.quantity}
                  onChange={(e) => updateSupply(idx, "quantity", e.target.value)}
                  placeholder="Ex. 2 bobines"
                  className="rounded-lg bg-black/50 border border-white/15 px-3 py-2 text-sm"
                />
                <input
                  type="url"
                  value={s.shopifyUrl}
                  onChange={(e) => updateSupply(idx, "shopifyUrl", e.target.value)}
                  placeholder="Lien produit Shopify (optionnel)"
                  className="rounded-lg bg-black/50 border border-white/15 px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-amber-400 text-black font-semibold hover:bg-amber-300 transition disabled:opacity-50"
          >
            {submitting ? "Publication en cours..." : "Publier dans NETFCOUTURE"}
          </button>
        </form>
      </div>
    </div>
  );
}
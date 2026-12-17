import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL est manquant pour exécuter le seed.");
}

const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const samplePdfUrl = "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf";

async function ensurePatternForVideo(
  videoId: string,
  title: string,
  sizes: string,
  format: string
) {
  const existing = await prisma.pattern.findFirst({
    where: { videoId },
  });
  if (existing) return existing;

  return prisma.pattern.create({
    data: {
      title,
      pdfUrl: samplePdfUrl,
      fileUrl: samplePdfUrl,
      sizes,
      format,
      video: {
        connect: { id: videoId },
      },
    },
  });
}

async function main() {
  const vestVideo = await prisma.video.upsert({
    where: { slug: "la-veste-tailleur-parfaite" },
    update: {},
    create: {
      title: "La Veste Tailleur Parfaite",
      slug: "la-veste-tailleur-parfaite",
      description:
        "Maîtrisez la coupe, l'entoilage thermocollant et la pose d'une doublure couture soignée en 6 étapes détaillées.",
      category: "FORMATION",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      thumbnailUrl:
        "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1400&q=80",
      isFeatured: true,
      supplies: {
        create: [
          { name: "Lainage tailleur", quantity: "1.80 m", shopifyUrl: null },
          { name: "Tissu doublure satin ou acétate", quantity: "1.40 m", shopifyUrl: null },
          { name: "Entoilage tissé moyen", quantity: "1.00 m", shopifyUrl: null },
        ],
      },
    },
  });

  await ensurePatternForVideo(
    vestVideo.id,
    "Patron Veste Tailleur Structurée (PDF A4 & A0)",
    "34-48",
    "PDF A4 & A0"
  );

  const dressVideo = await prisma.video.upsert({
    where: { slug: "robe-portefeuille-atelier-express" },
    update: {},
    create: {
      title: "Robe Portefeuille - Atelier Express",
      slug: "robe-portefeuille-atelier-express",
      description:
        "Apprenez à gérer les angles arrondis, le biais continu et le tombé fluide d'une robe portefeuille sans prise de tête.",
      category: "FORMATION",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
      thumbnailUrl:
        "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1200&q=80",
      isFeatured: false,
      supplies: {
        create: [
          { name: "Crêpe ou viscose fluide", quantity: "2.20 m", shopifyUrl: null },
          { name: "Fil polyester assorti", quantity: "2 bobines", shopifyUrl: null },
        ],
      },
    },
  });

  await ensurePatternForVideo(
    dressVideo.id,
    "Patron Robe Portefeuille Fluide (PDF Multi-tailles)",
    "XS-XL",
    "PDF A4"
  );

  await prisma.video.upsert({
    where: { slug: "les-rois-de-la-retouche-s01e01" },
    update: {},
    create: {
      title: "Les Rois de la Retouche - Épisode 1",
      slug: "les-rois-de-la-retouche-s01e01",
      description:
        "Défi chronométré entre créateurs : transformer une pièce fripée et trop grande en création ajustée en 45 minutes.",
      category: "EMISSION",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
      thumbnailUrl:
        "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1200&q=80",
      isFeatured: false,
      supplies: {
        create: [
          { name: "Aiguilles machine universelles 80/12", quantity: "1 boîte", shopifyUrl: null },
          { name: "Ciseaux de tailleur", quantity: "1 paire", shopifyUrl: null },
        ],
      },
    },
  });

  await prisma.video.upsert({
    where: { slug: "grand-concours-haute-couture-2026" },
    update: {},
    create: {
      title: "Grand Concours Haute Couture - Édition 2026",
      slug: "grand-concours-haute-couture-2026",
      description:
        "Découvrez les finalistes, le thème imposé et les critères d'évaluation du concours officiel NETFCOUTURE.",
      category: "CONCOURS",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4",
      thumbnailUrl:
        "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80",
      isFeatured: false,
      supplies: {
        create: [
          { name: "Craie tailleur & règle japonaise", quantity: "1 kit", shopifyUrl: null },
        ],
      },
    },
  });

  console.log("Seed NETFCOUTURE terminé avec succès.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
// Boutique (US-12 à US-14, #85) : catalogue public, commandes de l'utilisateur connecté, gestion par les admins
// (après requireAdmin). Pas de paiement : une commande est seulement enregistrée, et le stock baisse.
import { Prisma } from "../src/generated/prisma/client.js";
import { isRecord, isUniqueConstraintError, readText } from "./auth.js";
import { readId } from "./events.js";
import { prisma } from "./prisma.js";
import type { ApiResult } from "./respond.js";

const MAX_NAME_LENGTH = 80;
const MAX_CATEGORY_LENGTH = 40;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_URL_LENGTH = 500;
const MAX_PRICE = 1_000_000;
const MAX_STOCK = 100_000;
const MAX_QUANTITY = 99;
const MAX_ORDER_LINES = 50;

type ArticleRow = {
  id: number; nom: string; photoUrl: string; description: string; prix: number; stock: number;
  categorieId: number; enVente: boolean;
};

function toArticle(row: ArticleRow) {
  return {
    id: row.id,
    name: row.nom,
    photoUrl: row.photoUrl,
    description: row.description,
    price: row.prix,
    stock: row.stock,
    categoryId: row.categorieId,
    onSale: row.enVente,
  };
}

// Catalogue public : les articles en vente et tous les rayons.
export async function listCatalogue(): Promise<ApiResult> {
  try {
    const [categories, articles] = await Promise.all([
      prisma.categorie.findMany({ orderBy: { id: "asc" } }),
      prisma.article.findMany({ where: { enVente: true }, orderBy: { nom: "asc" } }),
    ]);
    return {
      status: 200,
      body: {
        categories: categories.map((row) => ({ id: row.id, name: row.nom })),
        articles: articles.map(toArticle),
      },
    };
  } catch (error: unknown) {
    console.error("Erreur lors de la lecture de la boutique :", error);
    return { status: 500, body: { error: "Impossible de charger la boutique." } };
  }
}

// Pour les admins : tous les articles, retirés de la vente compris, et ce qui empêche de les supprimer.
export async function listShopForAdmin(): Promise<ApiResult> {
  try {
    const [categories, articles] = await Promise.all([
      prisma.categorie.findMany({ orderBy: { id: "asc" }, include: { _count: { select: { articles: true } } } }),
      prisma.article.findMany({ orderBy: { nom: "asc" }, include: { _count: { select: { lignes: true } } } }),
    ]);
    return {
      status: 200,
      body: {
        categories: categories.map((row) => ({ id: row.id, name: row.nom, articleCount: row._count.articles })),
        articles: articles.map((row) => ({ ...toArticle(row), ordered: row._count.lignes > 0 })),
      },
    };
  } catch (error: unknown) {
    console.error("Erreur lors de la lecture de la boutique :", error);
    return { status: 500, body: { error: "Impossible de charger la boutique." } };
  }
}

export async function createArticle(body: unknown): Promise<ApiResult> {
  const input = await readArticle(body);
  if (typeof input === "string") return { status: 400, body: { error: input } };

  try {
    const article = await prisma.article.create({ data: input, select: { id: true } });
    return { status: 201, body: { id: article.id } };
  } catch (error: unknown) {
    return articleError(error);
  }
}

// Modifier un article, ou seulement le retirer de la vente (ou l'y remettre) avec { id, onSale }.
export async function updateArticle(body: unknown): Promise<ApiResult> {
  const id = isRecord(body) ? readId(body.id) : null;
  if (id === null || !isRecord(body)) return { status: 400, body: { error: "Article invalide." } };
  if (body.onSale !== undefined && typeof body.onSale !== "boolean") {
    return { status: 400, body: { error: "Article invalide." } };
  }

  let data: Prisma.ArticleUncheckedUpdateInput = {};
  if (body.name !== undefined) {
    const input = await readArticle(body);
    if (typeof input === "string") return { status: 400, body: { error: input } };
    data = input;
  }
  if (typeof body.onSale === "boolean") data.enVente = body.onSale;

  try {
    const { count } = await prisma.article.updateMany({ where: { id }, data });
    if (count === 0) return { status: 404, body: { error: "Article introuvable." } };
    return { status: 200, body: { id } };
  } catch (error: unknown) {
    return articleError(error);
  }
}

// Un article déjà commandé reste en base pour l'historique des commandes : on le retire de la vente.
export async function deleteArticle(body: unknown): Promise<ApiResult> {
  const id = isRecord(body) ? readId(body.id) : null;
  if (id === null) return { status: 400, body: { error: "Article invalide." } };

  try {
    const article = await prisma.article.findUnique({ where: { id }, include: { _count: { select: { lignes: true } } } });
    if (!article) return { status: 404, body: { error: "Article introuvable." } };
    if (article._count.lignes > 0) return orderedArticle();
    await prisma.article.delete({ where: { id } });
    return { status: 200, body: {} };
  } catch (error: unknown) {
    // Commandé entre la vérification et la suppression.
    if (isForeignKeyError(error)) return orderedArticle();
    console.error("Erreur lors de la suppression de l'article :", error);
    return { status: 500, body: { error: "Impossible de supprimer l'article." } };
  }
}

export async function createCategory(body: unknown): Promise<ApiResult> {
  const name = readCategoryName(body);
  if ("error" in name) return { status: 400, body: name };

  try {
    const category = await prisma.categorie.create({ data: { nom: name.value }, select: { id: true } });
    return { status: 201, body: { id: category.id } };
  } catch (error: unknown) {
    return categoryError(error);
  }
}

export async function renameCategory(body: unknown): Promise<ApiResult> {
  const id = isRecord(body) ? readId(body.id) : null;
  if (id === null) return { status: 400, body: { error: "Catégorie invalide." } };
  const name = readCategoryName(body);
  if ("error" in name) return { status: 400, body: name };

  try {
    const { count } = await prisma.categorie.updateMany({ where: { id }, data: { nom: name.value } });
    if (count === 0) return { status: 404, body: { error: "Catégorie introuvable." } };
    return { status: 200, body: { id } };
  } catch (error: unknown) {
    return categoryError(error);
  }
}

// Une catégorie qui contient des articles (même retirés de la vente) ne se supprime pas.
export async function deleteCategory(body: unknown): Promise<ApiResult> {
  const id = isRecord(body) ? readId(body.id) : null;
  if (id === null) return { status: 400, body: { error: "Catégorie invalide." } };

  try {
    const category = await prisma.categorie.findUnique({ where: { id }, include: { _count: { select: { articles: true } } } });
    if (!category) return { status: 404, body: { error: "Catégorie introuvable." } };
    if (category._count.articles > 0) return categoryInUse();
    await prisma.categorie.delete({ where: { id } });
    return { status: 200, body: {} };
  } catch (error: unknown) {
    if (isForeignKeyError(error)) return categoryInUse();
    console.error("Erreur lors de la suppression de la catégorie :", error);
    return { status: 500, body: { error: "Impossible de supprimer la catégorie." } };
  }
}

class OrderRefused extends Error {}

// Commande (US-13) : body { items: [{ id, quantity }] }. Le stock baisse et la commande est créée dans
// une même transaction ; chaque baisse vérifie le stock restant, donc deux commandes simultanées ne
// vendent pas le même dernier article. Un article refusé annule toute la commande.
export async function placeOrder(userId: number, body: unknown): Promise<ApiResult> {
  const items = readOrderItems(body);
  if (typeof items === "string") return { status: 400, body: { error: items } };

  try {
    const orderId = await prisma.$transaction(async (tx) => {
      const lines: { articleId: number; quantite: number; prixUnitaire: number }[] = [];
      for (const { id, quantity } of items) {
        const article = await tx.article.findUnique({ where: { id }, select: { nom: true, prix: true, enVente: true } });
        if (!article?.enVente) {
          throw new OrderRefused(article
            ? `« ${article.nom} » n'est plus en vente.`
            : "Un article de votre panier n'est plus en vente.");
        }
        const { count } = await tx.article.updateMany({
          where: { id, enVente: true, stock: { gte: quantity } },
          data: { stock: { decrement: quantity } },
        });
        if (count === 0) throw new OrderRefused(`Il ne reste pas assez de « ${article.nom} » en stock.`);
        lines.push({ articleId: id, quantite: quantity, prixUnitaire: article.prix });
      }
      const order = await tx.commande.create({ data: { userId, lignes: { create: lines } }, select: { id: true } });
      return order.id;
    });
    const order = await readOrders(userId, orderId);
    return { status: 201, body: { order: order[0] } };
  } catch (error: unknown) {
    if (error instanceof OrderRefused) return { status: 409, body: { error: error.message } };
    console.error("Erreur lors de la commande :", error);
    return { status: 500, body: { error: "Impossible d'enregistrer la commande. Réessayez." } };
  }
}

export async function listOrders(userId: number): Promise<ApiResult> {
  try {
    return { status: 200, body: { orders: await readOrders(userId) } };
  } catch (error: unknown) {
    console.error("Erreur lors de la lecture des commandes :", error);
    return { status: 500, body: { error: "Impossible de charger vos commandes." } };
  }
}

async function readOrders(userId: number, id?: number) {
  const rows = await prisma.commande.findMany({
    where: { userId, ...(id === undefined ? {} : { id }) },
    orderBy: { id: "desc" },
    include: { lignes: { orderBy: { id: "asc" }, include: { article: { select: { nom: true } } } } },
  });
  return rows.map((row) => {
    const lines = row.lignes.map((line) => ({
      articleId: line.articleId,
      name: line.article.nom,
      quantity: line.quantite,
      unitPrice: line.prixUnitaire,
    }));
    return {
      id: row.id,
      createdAt: row.creeLe.toISOString(),
      lines,
      total: lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0),
    };
  });
}

function readOrderItems(body: unknown): { id: number; quantity: number }[] | string {
  const raw = isRecord(body) ? body.items : null;
  if (!Array.isArray(raw) || raw.length === 0) return "Votre panier est vide.";
  if (raw.length > MAX_ORDER_LINES) return `Une commande compte au plus ${MAX_ORDER_LINES} articles différents.`;

  const items: { id: number; quantity: number }[] = [];
  for (const item of raw) {
    const id = isRecord(item) ? readId(item.id) : null;
    const quantity = isRecord(item) ? item.quantity : null;
    if (id === null) return "Un article du panier est invalide.";
    if (!Number.isInteger(quantity) || (quantity as number) < 1 || (quantity as number) > MAX_QUANTITY) {
      return `La quantité d'un article doit être un nombre entier de 1 à ${MAX_QUANTITY}.`;
    }
    if (items.some((other) => other.id === id)) return "Un article apparaît deux fois dans le panier.";
    items.push({ id, quantity: quantity as number });
  }
  return items;
}

async function readArticle(body: unknown): Promise<Prisma.ArticleUncheckedCreateInput | string> {
  if (!isRecord(body)) return "Les informations de l'article sont invalides.";

  const nom = readText(body.name);
  if (!nom) return "Le nom de l'article est obligatoire.";
  if (nom.length > MAX_NAME_LENGTH) return `Le nom ne doit pas dépasser ${MAX_NAME_LENGTH} caractères.`;

  if (body.description !== undefined && typeof body.description !== "string") return "La description est invalide.";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    return `La description ne doit pas dépasser ${MAX_DESCRIPTION_LENGTH} caractères.`;
  }

  if (body.photoUrl !== undefined && typeof body.photoUrl !== "string") return "L'adresse de la photo est invalide.";
  const photoUrl = typeof body.photoUrl === "string" ? body.photoUrl.trim() : "";
  if (photoUrl && !isWebUrl(photoUrl)) return "L'adresse de la photo doit commencer par https:// ou http://.";

  const prix = body.price;
  if (!Number.isInteger(prix) || (prix as number) < 0 || (prix as number) > MAX_PRICE) {
    return `Le prix doit être un nombre entier de spacebucks, de 0 à ${MAX_PRICE.toLocaleString("fr")}.`;
  }
  const stock = body.stock;
  if (!Number.isInteger(stock) || (stock as number) < 0 || (stock as number) > MAX_STOCK) {
    return `Le stock doit être un nombre entier de 0 à ${MAX_STOCK.toLocaleString("fr")}.`;
  }

  const categorieId = readId(body.categoryId);
  if (categorieId === null) return "Choisissez une catégorie.";
  if (!(await prisma.categorie.findUnique({ where: { id: categorieId }, select: { id: true } }))) {
    return "Cette catégorie n'existe plus.";
  }

  return { nom, description, photoUrl, prix: prix as number, stock: stock as number, categorieId };
}

function isWebUrl(value: string): boolean {
  if (value.length > MAX_URL_LENGTH) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function readCategoryName(body: unknown): { value: string } | { error: string } {
  const value = isRecord(body) ? readText(body.name) : null;
  if (!value) return { error: "Le nom de la catégorie est obligatoire." };
  if (value.length > MAX_CATEGORY_LENGTH) {
    return { error: `Le nom de la catégorie ne doit pas dépasser ${MAX_CATEGORY_LENGTH} caractères.` };
  }
  return { value };
}

function isForeignKeyError(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  // Comme pour isUniqueConstraintError : Turso ne transmet pas toujours le code SQLite.
  return error.code === "P2003" || error.message.includes("FOREIGN KEY constraint failed");
}

function orderedArticle(): ApiResult {
  return { status: 409, body: { error: "Cet article a déjà été commandé : retirez-le de la vente à la place." } };
}

function categoryInUse(): ApiResult {
  return {
    status: 409,
    body: { error: "Cette catégorie contient encore des articles : changez-les de catégorie ou supprimez-les d'abord." },
  };
}

function articleError(error: unknown): ApiResult {
  if (isForeignKeyError(error)) return { status: 400, body: { error: "Cette catégorie n'existe plus." } };
  console.error("Erreur lors de l'enregistrement de l'article :", error);
  return { status: 500, body: { error: "Impossible d'enregistrer l'article." } };
}

function categoryError(error: unknown): ApiResult {
  if (isUniqueConstraintError(error)) return { status: 409, body: { error: "Cette catégorie existe déjà." } };
  console.error("Erreur lors de l'enregistrement de la catégorie :", error);
  return { status: 500, body: { error: "Impossible d'enregistrer la catégorie." } };
}

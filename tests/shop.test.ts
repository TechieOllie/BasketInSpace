// Boutique (shop.ts, #85) : catalogue, gestion par les admins, commandes et stock.
import { describe, expect, it } from "vitest";
import { Client, prisma, signUp, unique } from "./helpers.js";

async function createCategory() {
  return prisma.categorie.create({ data: { nom: unique("Rayon") } });
}

async function createArticle({ stock = 10, price = 25, onSale = true, categoryId }: {
  stock?: number; price?: number; onSale?: boolean; categoryId?: number;
} = {}) {
  return prisma.article.create({
    data: {
      nom: unique("Article"), photoUrl: "", description: "", prix: price, stock, enVente: onSale,
      categorieId: categoryId ?? (await createCategory()).id,
    },
  });
}

const stockOf = async (id: number) => (await prisma.article.findUniqueOrThrow({ where: { id } })).stock;

describe("catalogue", () => {
  it("est public, contient les quatre rayons et cache les articles retirés de la vente", async () => {
    const onSale = await createArticle();
    const retired = await createArticle({ onSale: false });
    const { status, body } = await new Client().get("/api/shop");

    expect(status).toBe(200);
    expect(body.categories.map((c: { name: string }) => c.name)).toEqual(
      expect.arrayContaining(["Ballons", "Tenues", "Protections", "Matériel sportif"]),
    );
    const ids = body.articles.map((a: { id: number }) => a.id);
    expect(ids).toContain(onSale.id);
    expect(ids).not.toContain(retired.id);
  });
});

describe("gestion par les admins", () => {
  it("est refusée aux membres", async () => {
    const member = await signUp();
    expect((await member.get("/api/admin/articles")).status).toBe(403);
    expect((await member.post("/api/admin/articles", {})).status).toBe(403);
    expect((await member.post("/api/admin/categories", { name: unique("Rayon") })).status).toBe(403);
    expect((await new Client().get("/api/admin/articles")).status).toBe(401);
  });

  it("valide un article : nom, photo, prix et stock entiers, catégorie existante", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const category = await createCategory();
    const valid = { name: "Ballon lunaire", description: "Rebondit six fois plus haut.", photoUrl: "https://exemple.fr/ballon.png", price: 30, stock: 5, categoryId: category.id };

    for (const invalid of [
      { name: "  " }, { name: "x".repeat(81) }, { photoUrl: "javascript:alert(1)" }, { photoUrl: "ballon.png" },
      { price: -1 }, { price: 2.5 }, { price: "30" }, { stock: -1 }, { stock: 1.5 }, { categoryId: 999_999 }, { categoryId: null },
    ]) {
      expect((await admin.post("/api/admin/articles", { ...valid, ...invalid })).status, JSON.stringify(invalid)).toBe(400);
    }

    const created = await admin.post("/api/admin/articles", valid);
    expect(created.status).toBe(201);
    expect((await admin.patch("/api/admin/articles", { ...valid, id: created.body.id, price: 0, photoUrl: "" })).status).toBe(200);
    const saved = await prisma.article.findUniqueOrThrow({ where: { id: created.body.id } });
    expect(saved).toMatchObject({ nom: "Ballon lunaire", prix: 0, photoUrl: "", stock: 5, enVente: true });
    expect((await admin.patch("/api/admin/articles", { ...valid, id: 999_999 })).status).toBe(404);
  });

  it("supprime un article jamais commandé, et retire de la vente un article commandé", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const buyer = await signUp();
    const fresh = await createArticle();
    const ordered = await createArticle();
    expect((await buyer.post("/api/shop/orders", { items: [{ id: ordered.id, quantity: 1 }] })).status).toBe(201);

    expect((await admin.delete("/api/admin/articles", { id: ordered.id })).status).toBe(409);
    expect((await admin.patch("/api/admin/articles", { id: ordered.id, onSale: false })).status).toBe(200);
    expect((await prisma.article.findUniqueOrThrow({ where: { id: ordered.id } })).enVente).toBe(false);
    // La commande garde son article.
    expect((await buyer.get("/api/shop/orders")).body.orders[0].lines[0].name).toBe(ordered.nom);

    expect((await admin.delete("/api/admin/articles", { id: fresh.id })).status).toBe(200);
    expect(await prisma.article.findUnique({ where: { id: fresh.id } })).toBeNull();
  });

  it("gère les catégories : nom unique, pas de suppression tant qu'elles contiennent des articles", async () => {
    const admin = await signUp({ role: "ADMIN" });
    const name = unique("Rayon");
    const created = await admin.post("/api/admin/categories", { name });
    expect(created.status).toBe(201);
    expect((await admin.post("/api/admin/categories", { name })).status).toBe(409);
    expect((await admin.post("/api/admin/categories", { name: " " })).status).toBe(400);
    expect((await admin.patch("/api/admin/categories", { id: created.body.id, name: `${name}!` })).status).toBe(200);

    const article = await createArticle({ categoryId: created.body.id, onSale: false });
    expect((await admin.delete("/api/admin/categories", { id: created.body.id })).status).toBe(409);
    await prisma.article.delete({ where: { id: article.id } });
    expect((await admin.delete("/api/admin/categories", { id: created.body.id })).status).toBe(200);
  });
});

describe("commande", () => {
  it("demande une session", async () => {
    const article = await createArticle();
    expect((await new Client().post("/api/shop/orders", { items: [{ id: article.id, quantity: 1 }] })).status).toBe(401);
    expect((await new Client().get("/api/shop/orders")).status).toBe(401);
  });

  it("baisse le stock, garde le prix payé et apparaît dans mes commandes seulement", async () => {
    const [buyer, other] = [await signUp(), await signUp()];
    const [ball, shirt] = [await createArticle({ stock: 5, price: 30 }), await createArticle({ stock: 2, price: 45 })];

    const placed = await buyer.post("/api/shop/orders", { items: [{ id: ball.id, quantity: 3 }, { id: shirt.id, quantity: 2 }] });
    expect(placed.status).toBe(201);
    expect(placed.body.order.total).toBe(3 * 30 + 2 * 45);
    expect([await stockOf(ball.id), await stockOf(shirt.id)]).toEqual([2, 0]);

    // Un changement de prix ne modifie pas une commande passée.
    await prisma.article.update({ where: { id: ball.id }, data: { prix: 99 } });
    const mine = await buyer.get("/api/shop/orders");
    expect(mine.body.orders).toHaveLength(1);
    expect(mine.body.orders[0].lines).toEqual([
      { articleId: ball.id, name: ball.nom, quantity: 3, unitPrice: 30 },
      { articleId: shirt.id, name: shirt.nom, quantity: 2, unitPrice: 45 },
    ]);
    expect((await other.get("/api/shop/orders")).body.orders).toEqual([]);
  });

  it("refuse plus que le stock, une rupture ou un article retiré, sans rien vendre du reste", async () => {
    const buyer = await signUp();
    const [plenty, few, soldOut, retired] = [
      await createArticle({ stock: 10 }), await createArticle({ stock: 2 }),
      await createArticle({ stock: 0 }), await createArticle({ onSale: false }),
    ];

    for (const item of [{ id: few.id, quantity: 3 }, { id: soldOut.id, quantity: 1 }, { id: retired.id, quantity: 1 }, { id: 999_999, quantity: 1 }]) {
      const reply = await buyer.post("/api/shop/orders", { items: [{ id: plenty.id, quantity: 4 }, item] });
      expect(reply.status, JSON.stringify(item)).toBe(409);
    }
    // La première ligne de chaque commande refusée a été annulée avec elle.
    expect(await stockOf(plenty.id)).toBe(10);
    expect(await prisma.commande.count({ where: { userId: buyer.id } })).toBe(0);
  });

  it("valide le panier : vide, quantités entières de 1 à 99, pas de doublon", async () => {
    const buyer = await signUp();
    const article = await createArticle();
    for (const items of [[], null, [{ id: article.id, quantity: 0 }], [{ id: article.id, quantity: 100 }],
      [{ id: article.id, quantity: 1.5 }], [{ id: "1", quantity: 1 }], [{ id: article.id, quantity: 1 }, { id: article.id, quantity: 2 }]]) {
      expect((await buyer.post("/api/shop/orders", { items })).status, JSON.stringify(items)).toBe(400);
    }
  });

  it("ne vend pas le dernier article deux fois quand deux commandes arrivent ensemble", async () => {
    const article = await createArticle({ stock: 1 });
    const buyers = await Promise.all([signUp(), signUp(), signUp(), signUp()]);

    const replies = await Promise.all(buyers.map((buyer) => buyer.post("/api/shop/orders", { items: [{ id: article.id, quantity: 1 }] })));
    expect(replies.map((reply) => reply.status).sort()).toEqual([201, 409, 409, 409]);
    expect(await stockOf(article.id)).toBe(0);
    expect(await prisma.ligneCommande.count({ where: { articleId: article.id } })).toBe(1);
  });
});

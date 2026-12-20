// Boutique (#85) : types de l'API et panier, gardé dans le navigateur (localStorage) pour chaque compte.
// Le stock n'est réservé qu'à la commande : l'API le vérifie à nouveau.
import { useCallback, useState } from "react";

export type ShopCategory = { id: number; name: string };

export type ShopArticle = {
  id: number;
  name: string;
  description: string;
  photoUrl: string;
  price: number;
  stock: number;
  categoryId: number;
  onSale: boolean;
};

/** Vue admin : l'article a-t-il déjà été commandé (il ne peut alors plus être supprimé) ? */
export type AdminArticle = ShopArticle & { ordered: boolean };
export type AdminCategory = ShopCategory & { articleCount: number };

export type Order = {
  id: number;
  createdAt: string;
  lines: { articleId: number; name: string; quantity: number; unitPrice: number }[];
  total: number;
};

export type CartItem = { id: number; quantity: number };

/** Quantité maximale d'un article dans une commande (comme l'API). */
export const MAX_QUANTITY = 99;

export function formatPrice(price: number): string {
  return `${price.toLocaleString("fr")} spacebucks`;
}

export function maxQuantity(article: ShopArticle): number {
  return Math.min(article.stock, MAX_QUANTITY);
}

const storageKey = (userId: number) => `basketinspace-panier-${userId}`;

function readCart(userId: number | null): CartItem[] {
  if (userId === null) return [];
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey(userId)) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (item): item is CartItem =>
        Number.isInteger(item?.id) && Number.isInteger(item?.quantity) && item.quantity > 0,
    );
  } catch {
    return [];
  }
}

function writeCart(userId: number | null, items: CartItem[]) {
  if (userId === null) return;
  try {
    if (items.length === 0) localStorage.removeItem(storageKey(userId));
    else localStorage.setItem(storageKey(userId), JSON.stringify(items));
  } catch {
    // Stockage plein ou désactivé : le panier reste en mémoire pour cette visite.
  }
}

/** Le panier du compte connecté (vide et inutilisable sans compte). */
export function useCart(userId: number | null) {
  const [state, setState] = useState(() => ({ userId, items: readCart(userId) }));
  // Après une connexion ou une déconnexion, c'est le panier de l'autre compte qui compte.
  const items = state.userId === userId ? state.items : readCart(userId);

  const update = useCallback((change: (items: CartItem[]) => CartItem[]) => {
    setState((current) => {
      const next = change(current.userId === userId ? current.items : readCart(userId))
        .filter((item) => item.quantity > 0);
      writeCart(userId, next);
      return { userId, items: next };
    });
  }, [userId]);

  const setQuantity = useCallback((id: number, quantity: number) => {
    update((list) =>
      list.some((item) => item.id === id)
        ? list.map((item) => (item.id === id ? { ...item, quantity } : item))
        : [...list, { id, quantity }],
    );
  }, [update]);

  const remove = useCallback((id: number) => update((list) => list.filter((item) => item.id !== id)), [update]);
  const clear = useCallback(() => update(() => []), [update]);

  return { items, setQuantity, remove, clear };
}

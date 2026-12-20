// Panier de la boutique (US-13, #85) : quantités, total, commande puis confirmation.
// Le stock affiché peut avoir changé depuis : l'API vérifie tout à la commande, et refuse sans rien vendre.
import { useState } from "react";
import { Link } from "react-router-dom";
import { callApi } from "../shared/api";
import { formatPrice, maxQuantity, type CartItem, type Order, type ShopArticle } from "../shared/shop";
import Modal from "./Modal";
import "./AccountPage.css";
import "./ShopPage.css";

type Cart = {
  items: CartItem[];
  setQuantity: (id: number, quantity: number) => void;
  remove: (id: number) => void;
  clear: () => void;
};

export default function CartModal({
  articles,
  cart,
  onOrdered,
  onClose,
}: {
  articles: ShopArticle[];
  cart: Cart;
  /** Relit le catalogue : après une commande, ou quand l'API en refuse une (stock changé). */
  onOrdered: () => Promise<void>;
  onClose: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<Order | null>(null);

  const lines = cart.items.map((item) => {
    const article = articles.find((candidate) => candidate.id === item.id) ?? null;
    const problem = !article
      ? "Cet article n'est plus en vente."
      : article.stock === 0
        ? "Rupture de stock."
        : item.quantity > maxQuantity(article)
          ? `Plus que ${maxQuantity(article)} disponible${maxQuantity(article) > 1 ? "s" : ""}.`
          : "";
    return { item, article, problem };
  });
  const total = lines.reduce((sum, { item, article }) => sum + (article ? article.price * item.quantity : 0), 0);
  const blocked = lines.some((line) => line.problem);

  async function placeOrder() {
    setPending(true);
    setError("");
    const result = await callApi<{ order: Order }>("/api/shop/orders", "POST", {
      items: cart.items.map(({ id, quantity }) => ({ id, quantity })),
    });
    setPending(false);
    if (result.ok) {
      setOrder(result.data.order);
      cart.clear();
    } else {
      setError(result.error ?? "La commande a échoué. Réessayez.");
    }
    await onOrdered();
  }

  const title = order ? "Commande enregistrée" : "Votre panier";

  return (
    <Modal labelledBy="cart-title" onClose={onClose} header={<h2 id="cart-title" className="sb-display fs-4 m-0">{title}</h2>}>
      {order ? (
        <div className="modal-body">
          <p>
            Merci ! Votre commande n°{order.id} est enregistrée. Il n'y a rien à payer : la boutique est fictive.
          </p>
          <OrderLines order={order} />
          <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
            <Link className="btn btn-outline-secondary rounded-pill px-4" to="/compte#commandes">Voir mes commandes</Link>
            <button type="button" className="btn btn-primary rounded-pill px-4" onClick={onClose}>Continuer mes achats</button>
          </div>
        </div>
      ) : lines.length === 0 ? (
        <div className="modal-body">
          <p className="m-0">Votre panier est vide. Ajoutez des articles depuis le catalogue.</p>
          <div className="d-flex justify-content-end mt-4">
            <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose}>Fermer</button>
          </div>
        </div>
      ) : (
        <div className="modal-body">
          <ul className="sb-cart-lines list-unstyled m-0">
            {lines.map(({ item, article, problem }) => (
              <li key={item.id} className="sb-cart-line">
                <div className="sb-cart-line__what">
                  <p className="fw-bold m-0 text-break">{article?.name ?? "Article retiré"}</p>
                  {article ? <p className="small text-body-secondary m-0">{formatPrice(article.price)} l'unité</p> : null}
                  {problem ? <p className="small sb-shop-out m-0" role="alert">{problem}</p> : null}
                </div>
                {article && article.stock > 0 ? (
                  <div className="sb-cart-stepper" role="group" aria-label={`Quantité de ${article.name}`}>
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm rounded-pill"
                      aria-label="Un de moins"
                      disabled={item.quantity <= 1}
                      onClick={() => cart.setQuantity(item.id, Math.min(item.quantity - 1, maxQuantity(article)))}
                    >
                      −
                    </button>
                    <span className="sb-cart-stepper__value" aria-live="polite">{item.quantity}</span>
                    <button
                      type="button"
                      className="btn btn-outline-secondary btn-sm rounded-pill"
                      aria-label="Un de plus"
                      disabled={item.quantity >= maxQuantity(article)}
                      onClick={() => cart.setQuantity(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                ) : null}
                <button
                  type="button"
                  className="btn sb-btn-danger-outline btn-sm rounded-pill px-3"
                  aria-label={`Retirer ${article?.name ?? "cet article"} du panier`}
                  onClick={() => cart.remove(item.id)}
                >
                  Retirer
                </button>
              </li>
            ))}
          </ul>
          <p className="sb-cart-total d-flex justify-content-between mt-3 mb-0">
            <span>Total</span>
            <span className="fw-bold">{formatPrice(total)}</span>
          </p>
          {blocked ? (
            <p className="small text-body-secondary mt-2 mb-0">Retirez ou ajustez les articles signalés pour commander.</p>
          ) : null}
          {error ? <p className="sb-account-result sb-account-result--error mt-3" role="alert">{error}</p> : null}
          <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
            <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose}>Fermer</button>
            <button type="button" className="btn btn-primary rounded-pill px-4 sb-raised" disabled={pending || blocked} onClick={placeOrder}>
              {pending ? "Commande..." : "Commander"}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/** Lignes et total d'une commande, au prix payé. */
export function OrderLines({ order }: { order: Order }) {
  return (
    <>
      <ul className="sb-cart-lines list-unstyled m-0">
        {order.lines.map((line) => (
          <li key={line.articleId} className="sb-cart-line">
            <span className="sb-cart-line__what text-break">
              {line.quantity} × {line.name}
            </span>
            <span className="text-body-secondary">{formatPrice(line.quantity * line.unitPrice)}</span>
          </li>
        ))}
      </ul>
      <p className="sb-cart-total d-flex justify-content-between mt-3 mb-0">
        <span>Total</span>
        <span className="fw-bold">{formatPrice(order.total)}</span>
      </p>
    </>
  );
}

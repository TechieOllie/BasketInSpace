// Boutique (US-12, US-13, #17, #60, #85). Même gabarit que Calendrier et Administration : titre, puis panneau en verre.
// Le catalogue vient de l'API ; le panier est gardé dans le navigateur, pour les comptes connectés.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatPrice, maxQuantity, useCart, type ShopArticle, type ShopCategory } from "../shared/shop";
import type { User } from "../shared/types";
import { useApi } from "../shared/useApi";
import CartModal from "./CartModal";
import Footer from "./Footer";
import Navbar from "./Navbar";
import { SearchIcon } from "../shared/Icons";
import StarSky from "../shared/StarSky";
import "./ShopPage.css";

type Catalogue = { categories: ShopCategory[]; articles: ShopArticle[] };

export default function ShopPage({
  user = null,
  onLogout,
}: {
  user?: User | null;
  onLogout?: () => void;
}) {
  const { data, error, reload } = useApi<Catalogue>("/api/shop", "Impossible de charger la boutique. Rechargez la page.");
  const cart = useCart(user?.id ?? null);
  const [category, setCategory] = useState<number | "all">("all");
  const [query, setQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [added, setAdded] = useState("");

  // Une catégorie supprimée entre-temps revient à tout le catalogue.
  const activeCategory = category !== "all" && data?.categories.some((item) => item.id === category) ? category : "all";

  const visibleItems = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("fr");
    return (data?.articles ?? []).filter((item) => {
      const matchesCategory = activeCategory === "all" || item.categoryId === activeCategory;
      const matchesQuery =
        !normalizedQuery ||
        `${item.name} ${item.description}`.toLocaleLowerCase("fr").includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [data, activeCategory, query]);

  const cartCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const inCart = (id: number) => cart.items.find((item) => item.id === id)?.quantity ?? 0;

  function addToCart(article: ShopArticle) {
    cart.setQuantity(article.id, Math.min(inCart(article.id) + 1, maxQuantity(article)));
    setAdded(`« ${article.name} » ajouté au panier.`);
  }

  const empty = query.trim()
    ? { title: "Aucun résultat.", text: `Aucun article ne correspond à « ${query.trim()} ».` }
    : activeCategory === "all"
      ? { title: "Les rayons sont vides pour le moment.", text: "Les premiers articles arriveront bientôt." }
      : { title: "Ce rayon est vide pour le moment.", text: "Aucun article n’est proposé dans cette catégorie." };

  return (
    <div className="sb-page d-flex flex-column min-vh-100">
      <StarSky />
      <Navbar user={user} onLogout={onLogout} />

      <main className="container sb-shop-main py-5">
        <header className="mb-4 mb-lg-5 d-flex flex-wrap align-items-end justify-content-between gap-3">
          <div>
            <h1 className="sb-display sb-title sb-title-3d mb-3">La boutique</h1>
            <p className="fs-5 text-body-secondary m-0 sb-lead">
              Équipement sportif et matériel à acheter, réunis au même endroit.
            </p>
          </div>
          {user ? (
            <button type="button" className="btn btn-primary rounded-pill px-4 sb-raised sb-shop-cart-button" onClick={() => setCartOpen(true)}>
              Panier
              <span className="sb-shop-cart-count" aria-label={`${cartCount} ${cartCount > 1 ? "articles" : "article"}`}>{cartCount}</span>
            </button>
          ) : null}
        </header>

        <section className="sb-glass border sb-shop-panel" aria-label="Catalogue de la boutique">
          <div className="sb-shop-toolbar d-flex flex-wrap align-items-center">
            <div className="sb-shop-categories" role="group" aria-label="Catégories d’articles">
              {[{ id: "all" as const, name: "Tout le catalogue" }, ...(data?.categories ?? [])].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`sb-shop-category ${activeCategory === item.id ? "active" : ""}`}
                  aria-pressed={activeCategory === item.id}
                  onClick={() => setCategory(item.id)}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <p className="sb-count m-0" aria-live="polite">
              <span className="sb-count__number">{visibleItems.length}</span>{" "}
              {visibleItems.length > 1 ? "articles" : "article"}
            </p>
            <label className="sb-search sb-shop-search d-flex align-items-center gap-2">
              <SearchIcon />
              <span className="visually-hidden">Rechercher un article</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Rechercher"
              />
            </label>
          </div>

          <p className="sb-shop-added m-0" role="status" aria-live="polite">{added}</p>

          {error ? (
            <p className="sb-account-result sb-account-result--error pt-4 m-0" role="alert">{error}</p>
          ) : !data ? (
            <p className="text-body-secondary pt-4 m-0">Chargement de la boutique...</p>
          ) : visibleItems.length > 0 ? (
            <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-3 g-4 pt-2">
              {visibleItems.map((item) => {
                const quantity = inCart(item.id);
                const full = quantity >= maxQuantity(item);
                return (
                  <article className="col" key={item.id}>
                    <div className="sb-shop-item h-100">
                      <div className="sb-shop-item__image-wrap">
                        {item.photoUrl ? (
                          <img className="sb-shop-item__image w-100 h-100 object-fit-cover" src={item.photoUrl} alt={item.name} />
                        ) : (
                          <div className="sb-shop-item__image sb-shop-item__placeholder" aria-hidden="true">
                            <div className="sb-shop-empty__mark m-0"><span /></div>
                          </div>
                        )}
                      </div>
                      <div className="sb-shop-item__body">
                        <h2 className="fs-5 fw-bold mb-2 text-break">{item.name}</h2>
                        <p className="text-body-secondary mb-4 text-break">{item.description}</p>
                        <div className="d-flex justify-content-between align-items-center gap-3 mt-auto">
                          <span className="fw-bold">{formatPrice(item.price)}</span>
                          <span className={`small ${item.stock > 0 ? "text-body-secondary" : "sb-shop-out"}`}>
                            {item.stock > 0 ? `${item.stock.toLocaleString("fr")} en stock` : "Rupture de stock"}
                          </span>
                        </div>
                        {!user ? (
                          <Link className="btn btn-outline-secondary rounded-pill mt-3" to="/connexion">
                            Se connecter pour acheter
                          </Link>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary rounded-pill mt-3"
                            disabled={item.stock === 0 || full}
                            onClick={() => addToCart(item)}
                          >
                            {item.stock === 0 ? "Indisponible" : full ? "Tout le stock est dans le panier" : "Ajouter au panier"}
                          </button>
                        )}
                        {quantity > 0 ? (
                          <p className="small text-body-secondary text-center mt-2 mb-0">{quantity} dans votre panier</p>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="sb-shop-empty d-flex flex-column align-items-center justify-content-center text-center" role="status">
              <div className="sb-shop-empty__mark" aria-hidden="true">
                <span />
              </div>
              <h2 className="sb-display fs-3 mb-2">{empty.title}</h2>
              <p className="text-body-secondary m-0">{empty.text}</p>
            </div>
          )}
        </section>
      </main>

      {cartOpen && data ? (
        <CartModal articles={data.articles} cart={cart} onOrdered={reload} onClose={() => setCartOpen(false)} />
      ) : null}

      <Footer />
    </div>
  );
}

// Gestion de la boutique par les admins (US-14, #85) : catégories et articles.
// Un article déjà commandé ne se supprime pas (les commandes le gardent) : il se retire de la vente.
import { useCallback, useState } from "react";
import { callApi } from "../shared/api";
import { formatPrice, type AdminArticle, type AdminCategory } from "../shared/shop";
import { useApi } from "../shared/useApi";
import ArticleFormModal from "./ArticleFormModal";
import ConfirmModal from "./ConfirmModal";
import NameFormModal from "./NameFormModal";
import "./AccountPage.css";
import "./ClubsPage.css";
import "./ShopPage.css";

type Dialog =
  | { kind: "create-category" }
  | { kind: "rename-category" | "delete-category"; category: AdminCategory }
  | { kind: "create-article" }
  | { kind: "edit-article" | "delete-article"; article: AdminArticle }
  | null;

const CATEGORIES_URL = "/api/admin/categories";
const ARTICLES_URL = "/api/admin/articles";

export default function ShopAdminPanel() {
  const { data, error, reload } = useApi<{ categories: AdminCategory[]; articles: AdminArticle[] }>(
    ARTICLES_URL,
    "Impossible de charger la boutique. Rechargez la page.",
  );
  const [dialog, setDialog] = useState<Dialog>(null);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const close = useCallback(() => setDialog(null), []);

  async function setOnSale(article: AdminArticle, onSale: boolean) {
    setPendingId(article.id);
    setNotice(null);
    const result = await callApi(ARTICLES_URL, "PATCH", { id: article.id, onSale });
    await reload();
    setPendingId(null);
    setNotice(result.ok
      ? { kind: "success", text: onSale ? `« ${article.name} » est de nouveau en vente.` : `« ${article.name} » est retiré de la vente.` }
      : { kind: "error", text: result.error ?? "La modification a échoué. Réessayez." });
  }

  const categoryName = (id: number) => data?.categories.find((category) => category.id === id)?.name ?? "";

  return (
    <>
      <section className="sb-glass border sb-account-panel mt-4" aria-labelledby="admin-articles">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
          <div>
            <h2 id="admin-articles" className="sb-display sb-account-section__title">Boutique</h2>
            <p className="text-body-secondary m-0">
              Les articles retirés de la vente ne sont plus affichés dans la boutique. Un article déjà commandé ne
              peut pas être supprimé : retirez-le de la vente.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary rounded-pill px-3"
            disabled={!data || data.categories.length === 0}
            title={data?.categories.length === 0 ? "Créez d'abord une catégorie." : undefined}
            onClick={() => setDialog({ kind: "create-article" })}
          >
            Ajouter un article
          </button>
        </div>

        <p className={`sb-account-result sb-admin-notice ${notice ? `sb-account-result--${notice.kind}` : ""}`} role="status" aria-live="polite">
          {notice?.text}
        </p>

        {error ? (
          <p className="sb-account-result sb-account-result--error" role="alert">{error}</p>
        ) : !data ? (
          <p className="text-body-secondary m-0">Chargement des articles...</p>
        ) : data.articles.length === 0 ? (
          <p className="text-body-secondary m-0">Aucun article pour le moment.</p>
        ) : (
          <ul className="sb-club-rows list-unstyled m-0">
            {data.articles.map((article) => (
              <li key={article.id} className="d-flex flex-wrap align-items-center gap-3">
                <span className="sb-admin-article__thumb" aria-hidden="true">
                  {article.photoUrl ? <img src={article.photoUrl} alt="" /> : null}
                </span>
                <span className="sb-admin-article__what">
                  <span className="d-block fw-bold text-break">
                    {article.name}
                    {article.onSale ? null : <span className="sb-admin-you">retiré de la vente</span>}
                  </span>
                  <span className="d-block small text-body-secondary">
                    {categoryName(article.categoryId)} · {formatPrice(article.price)} ·{" "}
                    {article.stock > 0 ? `${article.stock.toLocaleString("fr")} en stock` : "rupture de stock"}
                  </span>
                </span>
                <span className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                    aria-label={`Modifier l'article ${article.name}`}
                    onClick={() => setDialog({ kind: "edit-article", article })}
                  >
                    Modifier
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                    disabled={pendingId === article.id}
                    onClick={() => setOnSale(article, !article.onSale)}
                  >
                    {article.onSale ? "Retirer de la vente" : "Remettre en vente"}
                  </button>
                  <button
                    type="button"
                    className="btn sb-btn-danger-outline btn-sm rounded-pill px-3"
                    aria-label={`Supprimer l'article ${article.name}`}
                    disabled={article.ordered}
                    title={article.ordered ? "Déjà commandé : retirez-le de la vente." : undefined}
                    onClick={() => setDialog({ kind: "delete-article", article })}
                  >
                    Supprimer
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="sb-glass border sb-account-panel mt-4" aria-labelledby="admin-categories">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
          <div>
            <h2 id="admin-categories" className="sb-display sb-account-section__title">Catégories de la boutique</h2>
            <p className="text-body-secondary m-0">Les rayons de la boutique. Une catégorie qui contient des articles ne peut pas être supprimée.</p>
          </div>
          <button type="button" className="btn btn-primary rounded-pill px-3" onClick={() => setDialog({ kind: "create-category" })}>
            Ajouter une catégorie
          </button>
        </div>

        {error ? null : !data ? (
          <p className="text-body-secondary m-0">Chargement des catégories...</p>
        ) : data.categories.length === 0 ? (
          <p className="text-body-secondary m-0">Aucune catégorie pour le moment.</p>
        ) : (
          <ul className="sb-club-rows list-unstyled m-0">
            {data.categories.map((category) => (
              <li key={category.id} className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <span className="text-break">
                  <span className="fw-bold">{category.name}</span>{" "}
                  <span className="small text-body-secondary">
                    {category.articleCount} {category.articleCount > 1 ? "articles" : "article"}
                  </span>
                </span>
                <span className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                    aria-label={`Renommer la catégorie ${category.name}`}
                    onClick={() => setDialog({ kind: "rename-category", category })}
                  >
                    Renommer
                  </button>
                  <button
                    type="button"
                    className="btn sb-btn-danger-outline btn-sm rounded-pill px-3"
                    aria-label={`Supprimer la catégorie ${category.name}`}
                    disabled={category.articleCount > 0}
                    title={category.articleCount > 0 ? "Cette catégorie contient encore des articles." : undefined}
                    onClick={() => setDialog({ kind: "delete-category", category })}
                  >
                    Supprimer
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {dialog?.kind === "create-category" ? (
        <NameFormModal
          title="Nouvelle catégorie"
          label="Nom de la catégorie"
          submitLabel="Créer la catégorie"
          save={(name) => callApi(CATEGORIES_URL, "POST", { name })}
          onClose={close}
          onSaved={reload}
        />
      ) : dialog?.kind === "rename-category" ? (
        <NameFormModal
          title="Renommer la catégorie"
          label="Nom de la catégorie"
          defaultValue={dialog.category.name}
          submitLabel="Enregistrer"
          save={(name) => callApi(CATEGORIES_URL, "PATCH", { id: dialog.category.id, name })}
          onClose={close}
          onSaved={reload}
        />
      ) : dialog?.kind === "delete-category" ? (
        <ConfirmModal
          title="Supprimer la catégorie ?"
          confirmLabel="Oui, supprimer"
          run={() => callApi(CATEGORIES_URL, "DELETE", { id: dialog.category.id })}
          onClose={close}
          onDone={reload}
        >
          La catégorie « {dialog.category.name} » sera retirée de la boutique.
        </ConfirmModal>
      ) : dialog?.kind === "create-article" || dialog?.kind === "edit-article" ? (
        <ArticleFormModal
          article={dialog.kind === "edit-article" ? dialog.article : undefined}
          categories={data?.categories ?? []}
          onClose={close}
          onSaved={reload}
        />
      ) : dialog?.kind === "delete-article" ? (
        <ConfirmModal
          title="Supprimer l'article ?"
          confirmLabel="Oui, supprimer"
          run={() => callApi(ARTICLES_URL, "DELETE", { id: dialog.article.id })}
          onClose={close}
          onDone={reload}
        >
          L'article « {dialog.article.name} » sera supprimé de la boutique. Il n'a jamais été commandé.
        </ConfirmModal>
      ) : null}
    </>
  );
}

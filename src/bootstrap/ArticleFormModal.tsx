// Ajouter ou modifier un article de la boutique (US-14, #85). L'API valide aussi chaque champ.
import { useState, type FormEvent } from "react";
import { callApi } from "../shared/api";
import type { AdminArticle, ShopCategory } from "../shared/shop";
import Field from "./FormField";
import Modal from "./Modal";
import "./AuthPage.css";

export default function ArticleFormModal({
  article,
  categories,
  onClose,
  onSaved,
}: {
  /** Absent pour un nouvel article. */
  article?: AdminArticle;
  categories: ShopCategory[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = {
      name: String(form.get("name")),
      categoryId: Number(form.get("categoryId")),
      price: Number(form.get("price")),
      stock: Number(form.get("stock")),
      photoUrl: String(form.get("photoUrl")),
      description: String(form.get("description")),
    };
    setPending(true);
    setError("");
    const result = article
      ? await callApi("/api/admin/articles", "PATCH", { ...body, id: article.id })
      : await callApi("/api/admin/articles", "POST", body);
    if (result.ok) {
      await onSaved();
      onClose();
      return;
    }
    setPending(false);
    setError(result.error ?? "L'enregistrement a échoué. Réessayez.");
  }

  return (
    <Modal
      labelledBy="article-form-title"
      onClose={onClose}
      closeOnBackdrop={false}
      header={<h2 id="article-form-title" className="sb-display fs-4 m-0">{article ? "Modifier l'article" : "Nouvel article"}</h2>}
    >
      <form className="modal-body sb-auth-form d-grid gap-3" onSubmit={handleSubmit}>
        <Field idPrefix="article" label="Nom" name="name" defaultValue={article?.name} required autoFocus />
        <div className="sb-auth-field">
          <label htmlFor="article-categoryId">Catégorie</label>
          <select id="article-categoryId" name="categoryId" className="form-control form-select" defaultValue={article?.categoryId ?? ""} required>
            <option value="" disabled>Choisir une catégorie</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>
        <div className="sb-article-form__pair d-grid gap-3">
          <Field idPrefix="article" label="Prix (spacebucks)" name="price" type="number" min={0} max={1_000_000} defaultValue={article?.price} required />
          <Field idPrefix="article" label="Stock" name="stock" type="number" min={0} max={100_000} defaultValue={article?.stock ?? 0} required />
        </div>
        <Field idPrefix="article" label="Adresse de la photo (facultative)" name="photoUrl" type="url" defaultValue={article?.photoUrl} />
        <div className="sb-auth-field">
          <label htmlFor="article-description">Description (facultative)</label>
          <textarea id="article-description" name="description" className="form-control" rows={3} maxLength={1000} defaultValue={article?.description ?? ""} />
        </div>
        {error ? <p className="sb-auth-notice" role="alert">{error}</p> : null}
        <div className="d-flex flex-wrap justify-content-end gap-2">
          <button type="button" className="btn btn-outline-secondary rounded-pill px-4" onClick={onClose}>Fermer</button>
          <button type="submit" className="btn btn-primary rounded-pill px-4 sb-raised" disabled={pending}>
            {pending ? "Enregistrement..." : article ? "Enregistrer" : "Ajouter l'article"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

import { useCallback, useEffect, useState } from "react";
import { callApi } from "./api";

/** Lit une adresse de l'API, et la relit si elle change ou avec reload(). Avec null, ne lit rien. */
export function useApi<T>(url: string | null, fallbackError: string) {
  const [result, setResult] = useState<{ url: string; data: T | null; error: string } | null>(null);

  const load = useCallback(async () => {
    if (url === null) return null;
    const response = await callApi<T>(url, "GET");
    return response.ok
      ? { url, data: response.data, error: "" }
      : { url, data: null, error: response.error ?? fallbackError };
  }, [url, fallbackError]);

  // Après un changement de page, la réponse de l'ancienne adresse est ignorée.
  const reload = useCallback(async () => {
    const next = await load();
    setResult((current) => (next && current?.url === next.url ? next : current));
  }, [load]);

  useEffect(() => {
    let active = true;
    load().then((next) => {
      if (active) setResult(next);
    });
    return () => {
      active = false;
    };
  }, [load]);

  // Le résultat d'une autre adresse (club précédent) ne doit pas s'afficher pendant le chargement.
  const current = result?.url === url ? result : null;
  return { data: current?.data ?? null, error: current?.error ?? "", reload };
}

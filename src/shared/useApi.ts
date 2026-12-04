import { useEffect, useState } from "react";
import { callApi } from "./api";

/** Lit une adresse de l'API, et la relit si elle change. */
export function useApi<T>(url: string, fallbackError: string) {
  const [result, setResult] = useState<{ url: string; data: T | null; error: string } | null>(null);

  useEffect(() => {
    let active = true;
    callApi<T>(url, "GET").then((response) => {
      if (!active) return;
      setResult(
        response.ok
          ? { url, data: response.data, error: "" }
          : { url, data: null, error: response.error ?? fallbackError },
      );
    });
    return () => {
      active = false;
    };
  }, [url, fallbackError]);

  // Le résultat d'une autre adresse (club précédent) ne doit pas s'afficher pendant le chargement.
  const current = result?.url === url ? result : null;
  return { data: current?.data ?? null, error: current?.error ?? "" };
}

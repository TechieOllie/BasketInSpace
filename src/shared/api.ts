// Appel JSON vers l'API, avec un message d'erreur lisible en cas d'échec.
export type ApiCall<T> = { ok: true; data: T } | { ok: false; error?: string };

export async function callApi<T = unknown>(url: string, method: string, body?: unknown): Promise<ApiCall<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    // Une erreur du proxy Vite ou d'Express peut renvoyer autre chose que du JSON.
    const data = await response.json().catch(() => null) as (T & { error?: string }) | null;
    if (!response.ok) return { ok: false, error: data?.error };
    return { ok: true, data: data as T };
  } catch (error: unknown) {
    console.error("Erreur de connexion à l'API :", error);
    return { ok: false, error: "Le serveur est indisponible. Vérifiez que l'API est démarrée." };
  }
}

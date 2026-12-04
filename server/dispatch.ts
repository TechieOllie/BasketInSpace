import type { ApiRequest, ApiResponse } from "./http.js";

type Handler = (request: ApiRequest, response: ApiResponse) => void | Promise<void>;
/** Pour chaque action (dernière partie de l'adresse), ses méthodes HTTP. */
export type Actions = Record<string, Record<string, Handler>>;

// Une fonction Vercel pour plusieurs adresses (l'offre gratuite en limite le nombre à 12).
// vercel.json renvoie /api/auth/login vers /api/auth?action=login. Selon ce que Vercel
// transmet, l'action se trouve dans l'adresse ou dans ?action= ; "" désigne /api/auth seul.
export async function dispatch(
  base: string,
  actions: Actions,
  request: ApiRequest,
  response: ApiResponse,
): Promise<void> {
  const { pathname, searchParams } = new URL(request.url ?? "/", "http://localhost");
  const fromPath = pathname.startsWith(`${base}/`) ? pathname.slice(base.length + 1) : "";
  const action = fromPath || (searchParams.get("action") ?? "");

  if (!Object.hasOwn(actions, action)) {
    response.status(404).json({ error: "Adresse inconnue." });
    return;
  }

  const methods = actions[action];
  const method = request.method ?? "";
  if (!Object.hasOwn(methods, method)) {
    response.setHeader("Allow", Object.keys(methods).join(", "));
    response.status(405).json({ error: "Méthode non autorisée." });
    return;
  }

  await methods[method](request, response);
}

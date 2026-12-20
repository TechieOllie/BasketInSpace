// /api/admin/ suivi de users, positions, articles ou categories, réservés aux admins
import type { ApiRequest, ApiResponse } from "../server/http.js";
import { listUsers, setUserRole } from "../server/admin.js";
import { type Actions, dispatch } from "../server/dispatch.js";
import { requireAdmin } from "../server/guards.js";
import { createPosition, deletePosition, renamePosition } from "../server/positions.js";
import { type ApiResult, sendResult } from "../server/respond.js";
import {
  createArticle, createCategory, deleteArticle, deleteCategory, listShopForAdmin, renameCategory, updateArticle,
} from "../server/shop.js";

function forAdmin(run: (adminId: number, body: unknown) => Promise<ApiResult>) {
  return async (request: ApiRequest, response: ApiResponse) => {
    const admin = await requireAdmin(request, response);
    if (admin) await sendResult(response, await run(admin.id, request.body));
  };
}

const ACTIONS: Actions = {
  users: { GET: forAdmin(() => listUsers()), PATCH: forAdmin(setUserRole) },
  positions: {
    POST: forAdmin((_adminId, body) => createPosition(body)),
    PATCH: forAdmin((_adminId, body) => renamePosition(body)),
    DELETE: forAdmin((_adminId, body) => deletePosition(body)),
  },
  articles: {
    GET: forAdmin(() => listShopForAdmin()),
    POST: forAdmin((_adminId, body) => createArticle(body)),
    PATCH: forAdmin((_adminId, body) => updateArticle(body)),
    DELETE: forAdmin((_adminId, body) => deleteArticle(body)),
  },
  categories: {
    POST: forAdmin((_adminId, body) => createCategory(body)),
    PATCH: forAdmin((_adminId, body) => renameCategory(body)),
    DELETE: forAdmin((_adminId, body) => deleteCategory(body)),
  },
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  await dispatch("/api/admin", ACTIONS, request, response);
}

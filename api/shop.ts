// /api/shop : catalogue public (US-12). /api/shop/orders : commandes de l'utilisateur connecté (US-13, #85).
import type { ApiRequest, ApiResponse } from "../server/http.js";
import { type Actions, dispatch } from "../server/dispatch.js";
import { requireUser } from "../server/guards.js";
import { sendResult } from "../server/respond.js";
import { listCatalogue, listOrders, placeOrder } from "../server/shop.js";

const ACTIONS: Actions = {
  "": {
    GET: async (_request, response) => {
      await sendResult(response, await listCatalogue());
    },
  },
  orders: {
    GET: async (request, response) => {
      const user = await requireUser(request, response);
      if (user) await sendResult(response, await listOrders(user.id));
    },
    POST: async (request, response) => {
      const user = await requireUser(request, response);
      if (user) await sendResult(response, await placeOrder(user.id, request.body));
    },
  },
};

export default async function handler(request: ApiRequest, response: ApiResponse) {
  await dispatch("/api/shop", ACTIONS, request, response);
}

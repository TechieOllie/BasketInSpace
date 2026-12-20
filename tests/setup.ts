// Chaque fichier de tests écoute l'API sur un port libre, et la ferme à la fin.
import { afterAll, beforeAll } from "vitest";
import { startApi, stopApi } from "./helpers.js";

beforeAll(startApi);
afterAll(stopApi);

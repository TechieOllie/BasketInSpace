// Tests de l'API (#84) : npm test.
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "vitest/config";

// Une base SQLite neuve à chaque lancement, dans le dossier temporaire : jamais prisma/dev.db.
const testDatabase = join(tmpdir(), `basketinspace-test-${process.pid}.db`);
process.env.TEST_DATABASE_PATH = testDatabase;

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    globalSetup: ["tests/globalSetup.ts"],
    setupFiles: ["tests/setup.ts"],
    // Une seule base pour tous les fichiers : ils passent l'un après l'autre.
    fileParallelism: false,
    env: {
      DATABASE_URL: `file:${testDatabase}`,
      AUTH_TOKEN_SECRET: "secret-reserve-aux-tests-0000000000000000",
      // Valeurs vides : dotenv ne les remplace pas par celles d'un .env, et server/prisma.ts
      // n'ouvre donc jamais la base Turso de production.
      TURSO_DATABASE_URL: "",
      TURSO_AUTH_TOKEN: "",
      VERCEL: "",
    },
  },
});

// Lance Prisma Studio sur la base SQLite locale (#38).
// Usage : npm run db:studio  (les options sont transmises : npm run db:studio -- --port 5556)
//
// Prisma Studio 7 lit le protocole de l'URL comme « tout ce qui précède :// ».
// Une URL SQLite au format Prisma (file:./prisma/dev.db) n'a pas de « :// » : Studio la
// refuse (« not supported for the "file:./prisma/dev.db" protocol ») alors qu'il sait
// ouvrir SQLite. On lui passe donc la même base sous la forme file:///chemin/absolu.
import "dotenv/config";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const prismaCli = require.resolve("prisma/build/index.js");
const extraArgs = process.argv.slice(2);
const databaseUrl = process.env.DATABASE_URL;
const studioArgs = ["studio", ...extraArgs];

const hasOwnUrl = extraArgs.some((arg) => arg === "--url" || arg.startsWith("--url="));

if (!hasOwnUrl && databaseUrl?.startsWith("file:") && !databaseUrl.startsWith("file://")) {
  // Chemin relatif à la racine du projet, comme pour l'API et les migrations.
  const databasePath = path.resolve(databaseUrl.slice("file:".length));

  if (!existsSync(databasePath)) {
    console.error(`Base introuvable : ${databasePath}`);
    console.error("Créez-la d'abord avec : npm run db:migrate");
    process.exit(1);
  }

  // Pas de pathToFileURL : Studio ne décode pas les %20, un dossier avec des espaces casserait.
  const posixPath = databasePath.replace(/\\/g, "/");
  const studioUrl = `file://${posixPath.startsWith("/") ? "" : "/"}${posixPath}`;
  studioArgs.push("--url", studioUrl);
}

const child = spawn(process.execPath, [prismaCli, ...studioArgs], { stdio: "inherit" });
child.on("exit", (code, signal) => {
  process.exit(signal ? 1 : (code ?? 0));
});
// Ctrl+C : le signal atteint aussi Studio (même groupe de processus), on attend qu'il se ferme.
process.on("SIGINT", () => {});
process.on("SIGTERM", () => child.kill("SIGTERM"));

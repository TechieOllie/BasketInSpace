// Crée la base des tests en appliquant toutes les migrations, comme sur Turso, puis la supprime à la fin.
import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import { tmpdir } from "node:os";

export default function setup() {
  const path = process.env.TEST_DATABASE_PATH;
  // Garde-fou : la base supprimée et recréée doit être celle du dossier temporaire.
  if (!path || !path.startsWith(tmpdir()) || !path.endsWith(".db")) {
    throw new Error(`Base de test inattendue : ${path ?? "(aucune)"}`);
  }
  const remove = () => {
    for (const suffix of ["", "-journal", "-wal", "-shm"]) rmSync(path + suffix, { force: true });
  };

  remove();
  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: `file:${path}` },
    stdio: "pipe",
  });
  return remove;
}

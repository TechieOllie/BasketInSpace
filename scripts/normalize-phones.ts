// Met les téléphones déjà enregistrés au format de src/shared/phone.ts (#58).
// Avant #58, seul un téléphone vide était refusé : un ancien numéro mal formé bloquerait
// l'enregistrement de « Mon compte ». Les numéros valides sont remis en forme
// (0612345678 → 06 12 34 56 78), les autres sont vidés (le téléphone est facultatif).
// Usage : npm run db:phones            → liste les changements, sans rien modifier
//         npm run db:phones -- --apply → les applique
import { prisma } from "../server/prisma.js";
import { normalizePhone } from "../src/shared/phone.js";

const apply = process.argv.includes("--apply");

const users = await prisma.user.findMany({
  where: { telephone: { not: null } },
  select: { id: true, pseudo: true, telephone: true },
  orderBy: { id: "asc" },
});

const changes = users.flatMap((user) => {
  const current = user.telephone ?? "";
  const next = normalizePhone(current);
  return next === current ? [] : [{ ...user, current, next }];
});

for (const change of changes) {
  const action = change.next === null ? "vidé (invalide)" : `→ « ${change.next} »`;
  console.log(`${change.pseudo} : « ${change.current} » ${action}`);
}

const cleared = changes.filter((change) => change.next === null).length;
console.log(
  `${users.length} téléphone(s) enregistré(s) : ${changes.length - cleared} à remettre en forme, ${cleared} invalide(s) à vider.`,
);

if (apply && changes.length > 0) {
  await prisma.$transaction(
    changes.map((change) => prisma.user.update({ where: { id: change.id }, data: { telephone: change.next } })),
  );
  console.log("Modifications enregistrées.");
} else if (changes.length > 0) {
  console.log("Rien n'a été modifié. Relancez avec --apply pour enregistrer.");
}

await prisma.$disconnect();

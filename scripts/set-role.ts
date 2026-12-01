// Donne ou retire le rôle administrateur à un compte existant (US-10).
// Usage : npm run user:role -- <pseudo ou e-mail> [ADMIN|USER]
import { prisma } from "../server/prisma.js";

const [identifier, roleArg = "ADMIN"] = process.argv.slice(2);
const role = roleArg.toUpperCase();

if (!identifier || (role !== "ADMIN" && role !== "USER")) {
  console.error("Usage : npm run user:role -- <pseudo ou e-mail> [ADMIN|USER]");
  process.exit(1);
}

const user = await prisma.user.findFirst({
  where: { OR: [{ pseudo: identifier }, { email: identifier.toLowerCase() }] },
});

if (!user) {
  console.error(`Aucun compte trouvé pour « ${identifier} ».`);
  await prisma.$disconnect();
  process.exit(1);
}

await prisma.user.update({ where: { id: user.id }, data: { role } });
console.log(`${user.pseudo} a maintenant le rôle ${role}.`);
await prisma.$disconnect();

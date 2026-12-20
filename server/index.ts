// API locale (npm run dev:api) : l'application de server/app.ts, sur le port 3001 par défaut.
import { app } from "./app.js";
import { prisma } from "./prisma.js";

const port = Number(process.env.PORT ?? 3001);

const server = app.listen(port, () => {
  console.log(`API BasketInSpace disponible sur http://localhost:${port}`);
});

const closeServer = async () => {
  server.close();
  await prisma.$disconnect();
};

process.once("SIGINT", closeServer);
process.once("SIGTERM", closeServer);

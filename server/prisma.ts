import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "../src/generated/prisma/client.js";

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoAuthToken = process.env.TURSO_AUTH_TOKEN;

function createPrismaClient() {
  if (tursoUrl) {
    if (!tursoAuthToken) {
      throw new Error("TURSO_AUTH_TOKEN est obligatoire avec TURSO_DATABASE_URL.");
    }

    return new PrismaClient({
      adapter: new PrismaLibSql({ url: tursoUrl, authToken: tursoAuthToken }),
    });
  }

  if (process.env.VERCEL) {
    throw new Error("Configurez TURSO_DATABASE_URL et TURSO_AUTH_TOKEN dans Vercel.");
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL est obligatoire pour la base SQLite locale.");
  }

  return new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: databaseUrl }),
  });
}

export const prisma = createPrismaClient();

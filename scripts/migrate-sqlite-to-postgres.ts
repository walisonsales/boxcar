/**
 * Copia os dados do SQLite (prisma/dev.db) para o PostgreSQL apontado
 * pela DATABASE_URL do .env.
 *
 * Uso:
 *   npm run db:migrate             # copia de verdade
 *   npm run db:migrate -- --dry-run   # só mostra o que seria copiado
 *
 * Requisito: as tabelas já devem existir no Postgres (rode `npx prisma db push`
 * com a URL do Postgres antes deste script).
 */
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const isDryRun = process.argv.includes("--dry-run");

function loadEnv() {
  try {
    const lines = readFileSync(".env", "utf8").split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(".*"|'.*'|[^\s#]*)/);
      if (!m || m[1] in process.env) continue;
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* sem .env */
  }
}

loadEnv();

const url = process.env.DATABASE_URL ?? "";
const stillSqlite = !url || /^file:|sqlite:/i.test(url);
if (stillSqlite && !isDryRun) {
  console.error(
    "A DATABASE_URL do .env ainda aponta para arquivo. Configure a URL do " +
      "Postgres (Neon) no .env antes de executar.",
  );
  process.exit(1);
}

const db = new DatabaseSync("prisma/dev.db");
const prisma = new PrismaClient();

const TABLES = [
  "WorkingDay",
  "SiteConfig",
  "AdminUser",
  "VehicleType",
  "Service",
  "Client",
  "Gift",
  "Booking",
  "BookingItem",
  "Referral",
];

function tableInfo(table: string): Array<{ name: string; type: string }> {
  return (
    (db.prepare(`PRAGMA table_info(${JSON.stringify(table)})`).all() as Array<{
      name?: string;
      type?: string;
    }>) ?? []
  ).map((c) => ({ name: c.name ?? "", type: c.type ?? "TEXT" }));
}

function convert(value: unknown, type: string): unknown {
  if (value === null || value === undefined) return null;
  const t = (type ?? "").toUpperCase();
  if (t === "BOOLEAN") {
    return value === true || value === 1 || value === "1";
  }
  if (t.includes("INT")) {
    return typeof value === "bigint" ? Number(value) : Number(value);
  }
  if (t.includes("REAL") || t.includes("NUMERIC") || t.includes("DECIMAL")) {
    return Number(value);
  }
  if (t.includes("DATE") || t.includes("TIME")) {
    if (typeof value === "number") return new Date(value);
    const d = new Date(String(value));
    return Number.isNaN(d.getTime()) ? String(value) : d;
  }
  if (value instanceof Uint8Array) return Buffer.from(value);
  return value;
}

async function copyTable(table: string): Promise<void> {
  const info = tableInfo(table);
  const cols = info.map((c) => c.name);
  const rows = db
    .prepare(`SELECT * FROM ${JSON.stringify(table)}`)
    .all() as Record<string, unknown>[];

  const sql = `INSERT INTO ${JSON.stringify(table)} (${cols
    .map((c) => JSON.stringify(c))
    .join(", ")}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(", ")})`;

  for (const row of rows) {
    const values = cols.map((c) => {
      const col = info.find((x) => x.name === c);
      return convert(row[c], col?.type ?? "TEXT");
    });
    if (!isDryRun) {
      await prisma.$executeRawUnsafe(sql, ...values);
    }
  }
  console.log(
    `${table}: ${rows.length} linha${rows.length === 1 ? "" : "s"} ${isDryRun ? "(dry-run)" : "copiadas"}`,
  );
}

async function main() {
  console.log(
    isDryRun ? "DRY RUN - nada será gravado no Postgres" : "Copiando dados para o Postgres...",
  );
  if (!isDryRun) {
    console.log("Limpando as tabelas de destino (evita duplicar)...");
    for (const t of [...TABLES].reverse()) {
      await prisma.$executeRawUnsafe(`DELETE FROM ${JSON.stringify(t)}`);
    }
  }
  for (const t of TABLES) {
    try {
      await copyTable(t);
    } catch (e) {
      console.error(`Erro em ${t}:`, e instanceof Error ? e.message : e);
      console.error(
        "Confira se o banco de destino está vazio e se `npx prisma db push` foi executado com a URL do Postgres.",
      );
      process.exit(1);
    }
  }
  console.log(isDryRun ? "Dry run concluído." : "Migração concluída!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
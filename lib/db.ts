import { createClient, type Client } from "@libsql/client";
import fs from "fs";
import path from "path";

// En local (o cualquier servidor con disco persistente) funciona sin configuración:
// usa un archivo SQLite común. En Vercel (o cualquier entorno serverless sin disco
// persistente) hay que definir TURSO_DATABASE_URL y TURSO_AUTH_TOKEN (gratis en
// turso.tech) y automáticamente usa esa base remota en su lugar. El código y las
// consultas SQL son exactamente los mismos en los dos casos.
const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoToken = process.env.TURSO_AUTH_TOKEN;

let db: Client;

if (tursoUrl) {
  db = createClient({ url: tursoUrl, authToken: tursoToken });
} else {
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  db = createClient({ url: `file:${path.join(dataDir, "laseruy.db")}` });
}

let schemaReady: Promise<void> | null = null;

function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = db
      .executeMultiple(
        `
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id),
        customer_name TEXT NOT NULL,
        customer_email TEXT NOT NULL,
        total_price INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'recibido',
        delivery TEXT NOT NULL DEFAULT 'Coordinar entrega',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL REFERENCES orders(id),
        kind TEXT NOT NULL,
        label TEXT NOT NULL,
        material_id TEXT NOT NULL,
        thickness_mm REAL NOT NULL,
        quantity INTEGER NOT NULL,
        unit_price INTEGER NOT NULL,
        total_price INTEGER NOT NULL,
        cut_length_mm REAL NOT NULL,
        width_mm REAL NOT NULL,
        height_mm REAL NOT NULL,
        template_json TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS files (
        id TEXT PRIMARY KEY,
        order_item_id TEXT NOT NULL REFERENCES order_items(id),
        kind TEXT NOT NULL,
        filename TEXT NOT NULL,
        mime TEXT NOT NULL,
        content_base64 TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      `
      )
      .then(() => undefined);
  }
  return schemaReady;
}

export async function getDb(): Promise<Client> {
  await ensureSchema();
  return db;
}

export default db;

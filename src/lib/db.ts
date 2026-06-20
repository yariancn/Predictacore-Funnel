import { Pool, type QueryResultRow } from "pg";

let pool: Pool | null = null;

function databaseUrl() {
  return process.env.DATABASE_URL?.trim() || null;
}

export function getPool() {
  const url = databaseUrl();
  if (!url) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: url,
      ssl: url.includes("localhost") ? false : { rejectUnauthorized: false },
    });
  }
  return pool;
}

export function isDbConfigured() {
  return Boolean(databaseUrl());
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const client = getPool();
  if (!client) throw new Error("Database not configured");
  const result = await client.query<T>(text, params);
  return result.rows;
}

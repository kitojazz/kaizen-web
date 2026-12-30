import { appendFileSync } from "node:fs";
import mysql, { type Pool } from "mysql2/promise";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { dbConfig } = require("../db/config") as {
  dbConfig: (extra?: Record<string, unknown>) => mysql.PoolOptions;
};

const globalForDb = globalThis as unknown as { kaizenPool?: Pool };

function enableSqlTrace(pool: Pool) {
  const file = process.env.KAIZEN_SQL_TRACE_FILE;
  if (!file) return;

  const trace = (sql: unknown) => {
    try {
      const normalized = String(sql ?? "").replace(/\s+/g, " ").trim();
      appendFileSync(file, `${JSON.stringify({ sql: normalized, t: Date.now() })}\n`);
    } catch {
      // El trace es solo para tests; nunca debe afectar a la app.
    }
  };

  const originalQuery = pool.query.bind(pool) as (...args: unknown[]) => unknown;
  const originalExecute = pool.execute.bind(pool) as (...args: unknown[]) => unknown;
  const target = pool as unknown as Record<string, unknown>;
  target.query = (...args: unknown[]) => {
    trace(args[0]);
    return originalQuery(...args);
  };
  target.execute = (...args: unknown[]) => {
    trace(args[0]);
    return originalExecute(...args);
  };
}

export function getPool(): Pool {
  if (!globalForDb.kaizenPool) {
    const pool = mysql.createPool(
      dbConfig({ connectionLimit: 8, waitForConnections: true }),
    );
    if (process.env.KAIZEN_SQL_TRACE === "1") enableSqlTrace(pool);
    globalForDb.kaizenPool = pool;
  }
  return globalForDb.kaizenPool;
}

/** DATETIME (UTC, como string "YYYY-MM-DD HH:mm:ss.SSS") -> ISO 8601. */
export function toIso(value: string | Date): string {
  if (value instanceof Date) return value.toISOString();
  return new Date(`${value.replace(" ", "T")}Z`).toISOString();
}

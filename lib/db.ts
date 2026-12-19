import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
import { SCHEMA_SQL } from './schema';

type Runner = { query: (text: string, params?: unknown[]) => Promise<any[]> };
let _sql: Runner | null = null;
let ready: Promise<void> | null = null;

function raw(): Runner {
  if (!_sql) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error('DATABASE_URL belum diatur');
    if (process.env.LOCAL_PG === '1') {
      // Khusus pengembangan lokal dengan Postgres biasa (bukan Neon).
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { Pool } = eval('require')('pg');
      const pool = new Pool({ connectionString: url });
      _sql = { query: async (t, p) => (await pool.query(t, p)).rows };
    } else {
      const n: NeonQueryFunction<false, false> = neon(url);
      _sql = { query: (t, p) => n.query(t, p as any[]) as Promise<any[]> };
    }
  }
  return _sql;
}

async function ensureSchema() {
  const s = raw();
  const [{ ok }] = (await s.query("select to_regclass('cbt_tka.log_pelanggaran') is not null as ok")) as { ok: boolean }[];
  const [buat, migrasi] = SCHEMA_SQL.split('-- Migrasi (aman dijalankan berulang)');
  const stmts = (ok ? migrasi : buat + migrasi).split(/;\s*\n/).map((x) => x.replace(/--.*$/gm, '').trim()).filter(Boolean);
  for (const st of stmts) await s.query(st);
}

/** Jalankan query berparameter ($1, $2, ...) dan kembalikan baris. */
export async function q<T = Record<string, any>>(text: string, params: unknown[] = []): Promise<T[]> {
  ready ||= ensureSchema().catch((e) => { ready = null; throw e; });
  await ready;
  return (await raw().query(text, params)) as T[];
}

export async function one<T = Record<string, any>>(text: string, params: unknown[] = []): Promise<T | null> {
  const r = await q<T>(text, params);
  return r[0] ?? null;
}

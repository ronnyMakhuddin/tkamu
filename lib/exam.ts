import { one, q } from './db';
import { nilaiSoal } from './scoring';
import type { Soal } from './types';

export type Urutan = { soal_id: number; opsi: string[] }[];
export type SesiRow = {
  id: number; ujian_id: number; siswa_id: number; mulai_at: string; batas_at: string; selesai_at: string | null;
  status: 'berlangsung' | 'terkunci' | 'selesai'; urutan: Urutan; jawaban: Record<string, any>; ragu: number[];
  pelanggaran: number; nilai: number | null; benar: number | null; percobaan: number;
};

export function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

export function genToken(n = 6) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const b = crypto.getRandomValues(new Uint8Array(n));
  return [...b].map((x) => abc[x % abc.length]).join('');
}

/** Hitung nilai dan tutup sesi. Aman dipanggil berkali-kali. */
export async function selesaikanSesi(sesiId: number) {
  const s = await one<SesiRow>('select * from cbt_tka.sesi where id=$1', [sesiId]);
  if (!s) return null;
  if (s.status === 'selesai') return s;
  const u = await one<{ skor_parsial: boolean }>('select skor_parsial from cbt_tka.ujian where id=$1', [s.ujian_id]);
  const ids = s.urutan.map((x) => x.soal_id);
  const soal = await q<Soal>('select id, tipe, kunci, bobot from cbt_tka.soal where id = any($1)', [ids]);
  let total = 0, dapat = 0, benar = 0;
  for (const so of soal) {
    const b = Number(so.bobot) || 1;
    const v = nilaiSoal(so.tipe, so.kunci, s.jawaban[String(so.id)], !!u?.skor_parsial);
    total += b; dapat += v * b; if (v === 1) benar++;
  }
  const nilai = total ? Math.round((dapat / total) * 10000) / 100 : 0;
  return one<SesiRow>("update cbt_tka.sesi set status='selesai', selesai_at=now(), nilai=$2, benar=$3 where id=$1 returning *", [sesiId, nilai, benar]);
}

/** Tutup otomatis sesi yang waktunya sudah habis. */
export async function tutupKadaluarsa(where = '', params: unknown[] = []) {
  const rows = await q<{ id: number }>(`select id from cbt_tka.sesi where status<>'selesai' and batas_at < now() ${where}`, params);
  for (const r of rows) await selesaikanSesi(r.id);
}

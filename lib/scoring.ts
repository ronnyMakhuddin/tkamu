import type { Jawaban, Kunci, Tipe } from './types';

/** Mengembalikan skor 0..1 untuk satu soal. */
export function nilaiSoal(tipe: Tipe, kunci: Kunci, jawab: Jawaban | undefined, parsial: boolean): number {
  if (jawab == null) return 0;
  if (tipe === 'pg') return jawab === kunci ? 1 : 0;
  if (tipe === 'mcma') {
    const k = new Set(kunci as string[]);
    const j = new Set(Array.isArray(jawab) ? jawab : []);
    if (!j.size) return 0;
    const benar = [...j].filter((x) => k.has(x)).length;
    const salah = j.size - benar;
    if (benar === k.size && salah === 0) return 1;
    return parsial ? Math.max(0, (benar - salah) / k.size) : 0;
  }
  const k = kunci as Record<string, boolean>;
  const j = (jawab && typeof jawab === 'object' && !Array.isArray(jawab) ? jawab : {}) as Record<string, boolean>;
  const ids = Object.keys(k);
  if (!ids.length) return 0;
  const benar = ids.filter((id) => j[id] === k[id]).length;
  if (benar === ids.length) return 1;
  return parsial ? benar / ids.length : 0;
}

export function terjawab(tipe: Tipe, j: Jawaban | undefined) {
  if (j == null) return false;
  if (tipe === 'pg') return typeof j === 'string' && j !== '';
  if (tipe === 'mcma') return Array.isArray(j) && j.length > 0;
  return typeof j === 'object' && Object.keys(j).length > 0;
}

import { handle, bad } from '@/lib/api';
import { q, one } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { cleanSoal } from '@/lib/soal';

/** Body: { rows: [{ jenjang, mapel (nama), tipe, stimulus, pertanyaan, opsi, kunci, label_kategori, bobot, pembahasan }] } */
export const POST = handle(async (req: Request) => {
  await requireAdmin();
  const { rows } = await req.json();
  if (!Array.isArray(rows) || !rows.length) throw bad('Tidak ada soal untuk diimpor');
  if (rows.length > 1000) throw bad('Maksimal 1000 soal per impor');
  const mapelCache = new Map<string, number>();
  const hasil: { baris: number; ok: boolean; pesan?: string; id?: number }[] = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    try {
      let mapel_id: number | null = null;
      const nm = String(r.mapel || '').trim();
      if (nm) {
        const key = `${r.jenjang}|${nm.toLowerCase()}`;
        if (!mapelCache.has(key)) {
          const m = await one<{ id: number }>('insert into cbt_tka.mapel(nama, jenjang) values ($1,$2) on conflict (nama, jenjang) do update set nama=excluded.nama returning id', [nm, r.jenjang]);
          mapelCache.set(key, m!.id);
        }
        mapel_id = mapelCache.get(key)!;
      }
      const s = cleanSoal({ ...r, mapel_id });
      const ins = await one<{ id: number }>(`insert into cbt_tka.soal(mapel_id, jenjang, tipe, stimulus, pertanyaan, opsi, kunci, label_kategori, bobot, pembahasan)
        values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id`,
        [s.mapel_id, s.jenjang, s.tipe, s.stimulus, s.pertanyaan, JSON.stringify(s.opsi), JSON.stringify(s.kunci), JSON.stringify(s.label_kategori), s.bobot, s.pembahasan]);
      hasil.push({ baris: r._baris ?? i + 2, ok: true, id: ins!.id });
    } catch (e: any) {
      hasil.push({ baris: r._baris ?? i + 2, ok: false, pesan: e.message });
    }
  }
  return { berhasil: hasil.filter((h) => h.ok).length, gagal: hasil.filter((h) => !h.ok), total: rows.length };
});

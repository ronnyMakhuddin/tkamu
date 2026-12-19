import { handle, bad } from '@/lib/api';
import { q, one } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { genToken } from '@/lib/exam';
import { JENJANG } from '@/lib/types';

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_: Request, { params }: Ctx) => {
  await requireAdmin();
  const id = Number((await params).id);
  const u = await one('select u.*, m.nama mapel from cbt_tka.ujian u left join cbt_tka.mapel m on m.id=u.mapel_id where u.id=$1', [id]);
  if (!u) throw bad('Ujian tidak ditemukan');
  const soal = await q<{ soal_id: number }>('select soal_id from cbt_tka.ujian_soal where ujian_id=$1 order by urutan', [id]);
  return { ...u, soal_ids: soal.map((s) => s.soal_id) };
});

export const PUT = handle(async (req: Request, { params }: Ctx) => {
  await requireAdmin();
  const id = Number((await params).id);
  const b = await req.json();
  if (b.token_baru) return one('update cbt_tka.ujian set token=$2 where id=$1 returning token', [id, genToken()]);
  if (typeof b.aktif === 'boolean' && Object.keys(b).length === 1) return one('update cbt_tka.ujian set aktif=$2 where id=$1 returning aktif', [id, b.aktif]);
  if (!String(b.nama || '').trim()) throw bad('Nama ujian wajib diisi');
  if (!JENJANG.includes(b.jenjang)) throw bad('Pilih jenjang');
  const u = await one(`update cbt_tka.ujian set nama=$2, jenjang=$3, mapel_id=$4, durasi_menit=$5, mulai=$6, selesai=$7, acak_soal=$8, acak_opsi=$9,
      maks_pelanggaran=$10, skor_parsial=$11, tampil_nilai=$12, tampil_pembahasan=$13, aktif=$14, keterangan=$15, maks_percobaan=$16 where id=$1 returning *`,
    [id, String(b.nama).trim(), b.jenjang, b.mapel_id || null, Math.max(1, Number(b.durasi_menit) || 60), b.mulai || null, b.selesai || null,
      !!b.acak_soal, !!b.acak_opsi, Math.max(0, Number(b.maks_pelanggaran) || 0), !!b.skor_parsial, !!b.tampil_nilai, !!b.tampil_pembahasan, !!b.aktif, String(b.keterangan || ''), Math.max(0, Number(b.maks_percobaan) || 0)]);
  if (Array.isArray(b.soal_ids)) {
    await q('delete from cbt_tka.ujian_soal where ujian_id=$1', [id]);
    const ids = b.soal_ids.map(Number).filter(Boolean);
    if (ids.length) await q('insert into cbt_tka.ujian_soal(ujian_id, soal_id, urutan) select $1, x, o from unnest($2::int[]) with ordinality t(x, o)', [id, ids]);
  }
  return u;
});

export const DELETE = handle(async (_: Request, { params }: Ctx) => {
  await requireAdmin();
  await q('delete from cbt_tka.ujian where id=$1', [Number((await params).id)]);
  return { ok: true };
});

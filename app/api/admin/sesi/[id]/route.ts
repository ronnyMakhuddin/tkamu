import { handle, bad } from '@/lib/api';
import { q, one } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { selesaikanSesi, type SesiRow } from '@/lib/exam';
import { nilaiSoal } from '@/lib/scoring';
import type { Soal } from '@/lib/types';

type Ctx = { params: Promise<{ id: string }> };

/** Detail sesi: jawaban per soal + log pelanggaran (riwayat pengerjaan). */
export const GET = handle(async (_: Request, { params }: Ctx) => {
  await requireAdmin();
  const id = Number((await params).id);
  const s = await one<SesiRow & { nama: string; email: string; ujian: string; skor_parsial: boolean }>(`select s.*, w.nama, w.email, u.nama ujian, u.skor_parsial from cbt_tka.sesi s
    join cbt_tka.siswa w on w.id=s.siswa_id join cbt_tka.ujian u on u.id=s.ujian_id where s.id=$1`, [id]);
  if (!s) throw bad('Sesi tidak ditemukan');
  const soal = await q<Soal>('select * from cbt_tka.soal where id = any($1)', [s.urutan.map((x) => x.soal_id)]);
  const map = new Map(soal.map((x) => [x.id, x]));
  const items = s.urutan.map((u, i) => {
    const so = map.get(u.soal_id);
    if (!so) return null;
    const j = s.jawaban[String(so.id)];
    return { no: i + 1, soal: so, jawaban: j ?? null, skor: nilaiSoal(so.tipe, so.kunci, j, s.skor_parsial) };
  }).filter(Boolean);
  const log = await q('select jenis, detail, at from cbt_tka.log_pelanggaran where sesi_id=$1 order by id', [id]);
  return { sesi: s, items, log };
});

/** Aksi pengawas: buka kunci, tambah waktu, paksa selesai, reset. */
export const POST = handle(async (req: Request, { params }: Ctx) => {
  await requireAdmin();
  const id = Number((await params).id);
  const { aksi, menit } = await req.json();
  if (aksi === 'buka') return one("update cbt_tka.sesi set status='berlangsung', pelanggaran=0 where id=$1 and status='terkunci' returning id", [id]);
  if (aksi === 'tambah_waktu') return one("update cbt_tka.sesi set batas_at = greatest(batas_at, now()) + ($2::text || ' minutes')::interval, status = case when status='selesai' then status else 'berlangsung' end where id=$1 returning batas_at", [id, String(Math.max(1, Number(menit) || 5))]);
  if (aksi === 'selesai') return selesaikanSesi(id);
  if (aksi === 'reset') { await q('delete from cbt_tka.sesi where id=$1', [id]); return { ok: true }; }
  throw bad('Aksi tidak dikenal');
});

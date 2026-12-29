import { handle, bad } from '@/lib/api';
import { q, one } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import type { Soal } from '@/lib/types';

type Ctx = { params: Promise<{ id: string }> };

/** Soal ujian lengkap dengan kunci untuk pratinjau admin. Hanya membaca: tidak membuat sesi. */
export const GET = handle(async (_: Request, { params }: Ctx) => {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) throw bad('Ujian tidak ditemukan');
  const ujian = await one('select u.id, u.nama, u.jenjang, u.durasi_menit, u.acak_soal, u.acak_opsi, m.nama mapel from cbt_tka.ujian u left join cbt_tka.mapel m on m.id=u.mapel_id where u.id=$1', [id]);
  if (!ujian) throw bad('Ujian tidak ditemukan');
  const soal = await q<Soal>('select s.id, s.tipe, s.stimulus, s.pertanyaan, s.opsi, s.label_kategori, s.kunci, s.pembahasan from cbt_tka.ujian_soal x join cbt_tka.soal s on s.id=x.soal_id where x.ujian_id=$1 order by x.urutan', [id]);
  return { ujian, soal };
});

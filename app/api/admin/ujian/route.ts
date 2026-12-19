import { handle, bad } from '@/lib/api';
import { q, one } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { genToken } from '@/lib/exam';
import { JENJANG } from '@/lib/types';

export const GET = handle(async () => {
  await requireAdmin();
  return q(`select u.*, m.nama mapel,
    (select count(*)::int from cbt_tka.ujian_soal x where x.ujian_id=u.id) jumlah_soal,
    (select count(distinct siswa_id)::int from cbt_tka.sesi s where s.ujian_id=u.id) peserta,
    (select count(*)::int from cbt_tka.sesi s where s.ujian_id=u.id and s.status='berlangsung') aktif_now
    from cbt_tka.ujian u left join cbt_tka.mapel m on m.id=u.mapel_id order by u.id desc`);
});

export const POST = handle(async (req: Request) => {
  await requireAdmin();
  const b = await req.json();
  if (!String(b.nama || '').trim()) throw bad('Nama ujian wajib diisi');
  if (!JENJANG.includes(b.jenjang)) throw bad('Pilih jenjang');
  return one(`insert into cbt_tka.ujian(nama, jenjang, mapel_id, durasi_menit, token) values ($1,$2,$3,$4,$5) returning *`,
    [String(b.nama).trim(), b.jenjang, b.mapel_id || null, Number(b.durasi_menit) || 60, genToken()]);
});

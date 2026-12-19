import { handle } from '@/lib/api';
import { q, one } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

type Ctx = { params: Promise<{ id: string }> };

/** Riwayat pengerjaan satu siswa. */
export const GET = handle(async (_: Request, { params }: Ctx) => {
  await requireAdmin();
  const id = Number((await params).id);
  const siswa = await one('select id, email, nama, last_login, created_at from cbt_tka.siswa where id=$1', [id]);
  const riwayat = await q(`select s.id, s.percobaan, s.status, s.mulai_at, s.selesai_at, s.nilai, s.benar, (select count(*)::int from cbt_tka.log_pelanggaran l where l.sesi_id=s.id) pelanggaran, jsonb_array_length(s.urutan) jumlah,
      u.nama ujian, u.jenjang, m.nama mapel
    from cbt_tka.sesi s join cbt_tka.ujian u on u.id=s.ujian_id left join cbt_tka.mapel m on m.id=u.mapel_id where s.siswa_id=$1 order by s.mulai_at desc`, [id]);
  return { siswa, riwayat };
});

export const DELETE = handle(async (_: Request, { params }: Ctx) => {
  await requireAdmin();
  await q('delete from cbt_tka.siswa where id=$1', [Number((await params).id)]);
  return { ok: true };
});

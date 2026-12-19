import { handle } from '@/lib/api';
import { q } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export const GET = handle(async (req: Request) => {
  await requireAdmin();
  const cari = new URL(req.url).searchParams.get('cari') || '';
  return q(`select w.id, w.email, w.nama, w.last_login, w.created_at,
      count(s.id)::int ujian, round(avg(s.nilai), 2) rata, (select count(*)::int from cbt_tka.log_pelanggaran l join cbt_tka.sesi x on x.id=l.sesi_id where x.siswa_id=w.id) pelanggaran
    from cbt_tka.siswa w left join cbt_tka.sesi s on s.siswa_id=w.id
    where ($1 = '' or w.nama ilike '%'||$1||'%' or w.email ilike '%'||$1||'%')
    group by w.id order by w.nama limit 500`, [cari]);
});

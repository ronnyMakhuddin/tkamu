import { handle } from '@/lib/api';
import { q } from '@/lib/db';
import { requireSiswa } from '@/lib/auth';
import { tutupKadaluarsa } from '@/lib/exam';

export const GET = handle(async () => {
  const me = await requireSiswa();
  await tutupKadaluarsa('and siswa_id=$1', [me.id]);
  return q(`select s.id, s.percobaan, s.ujian_id, s.status, s.mulai_at, s.selesai_at, s.benar, s.pelanggaran, jsonb_array_length(s.urutan) jumlah,
      case when u.tampil_nilai then s.nilai end nilai, u.nama ujian, u.jenjang, m.nama mapel, u.tampil_pembahasan
    from cbt_tka.sesi s join cbt_tka.ujian u on u.id=s.ujian_id left join cbt_tka.mapel m on m.id=u.mapel_id
    where s.siswa_id=$1 order by s.mulai_at desc`, [me.id]);
});

import { handle } from '@/lib/api';
import { q } from '@/lib/db';
import { requireSiswa } from '@/lib/auth';
import { tutupKadaluarsa } from '@/lib/exam';

/** Daftar ujian aktif (token tidak dikirim). */
export const GET = handle(async () => {
  const me = await requireSiswa();
  await tutupKadaluarsa('and siswa_id=$1', [me.id]);
  return q(`select u.id, u.nama, u.jenjang, u.durasi_menit, u.mulai, u.selesai, u.keterangan, m.nama mapel,
      (select count(*)::int from cbt_tka.ujian_soal x where x.ujian_id=u.id) jumlah_soal,
      s.id sesi_id, s.status sesi_status, s.nilai
    from cbt_tka.ujian u left join cbt_tka.mapel m on m.id=u.mapel_id
    left join cbt_tka.sesi s on s.ujian_id=u.id and s.siswa_id=$1
    where u.aktif and (u.selesai is null or u.selesai > now() or s.id is not null)
    order by u.jenjang, u.nama`, [me.id]);
});

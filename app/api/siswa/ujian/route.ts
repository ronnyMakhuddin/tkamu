import { handle } from '@/lib/api';
import { q } from '@/lib/db';
import { requireSiswa } from '@/lib/auth';
import { tutupKadaluarsa } from '@/lib/exam';

/** Daftar ujian aktif + ringkasan percobaan siswa. */
export const GET = handle(async () => {
  const me = await requireSiswa();
  await tutupKadaluarsa('and siswa_id=$1', [me.id]);
  return q(`select u.id, u.nama, u.jenjang, u.durasi_menit, u.mulai, u.selesai, u.keterangan, u.maks_percobaan, m.nama mapel,
      (select count(*)::int from cbt_tka.ujian_soal x where x.ujian_id=u.id) jumlah_soal,
      (select count(*)::int from cbt_tka.sesi s where s.ujian_id=u.id and s.siswa_id=$1) percobaan,
      (select s.id from cbt_tka.sesi s where s.ujian_id=u.id and s.siswa_id=$1 and s.status<>'selesai' order by percobaan desc limit 1) sesi_jalan,
      (select s.id from cbt_tka.sesi s where s.ujian_id=u.id and s.siswa_id=$1 and s.status='selesai' order by percobaan desc limit 1) sesi_terakhir,
      case when u.tampil_nilai then (select s.nilai from cbt_tka.sesi s where s.ujian_id=u.id and s.siswa_id=$1 and s.status='selesai' order by percobaan desc limit 1) end nilai_terakhir,
      case when u.tampil_nilai then (select max(s.nilai) from cbt_tka.sesi s where s.ujian_id=u.id and s.siswa_id=$1 and s.status='selesai') end nilai_terbaik
    from cbt_tka.ujian u left join cbt_tka.mapel m on m.id=u.mapel_id
    where u.aktif and (u.selesai is null or u.selesai > now() or exists (select 1 from cbt_tka.sesi s where s.ujian_id=u.id and s.siswa_id=$1))
    order by u.jenjang, u.nama`, [me.id]);
});

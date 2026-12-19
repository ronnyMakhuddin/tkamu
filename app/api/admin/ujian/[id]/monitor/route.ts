import { handle } from '@/lib/api';
import { q } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { tutupKadaluarsa } from '@/lib/exam';

export const GET = handle(async (_: Request, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const id = Number((await params).id);
  await tutupKadaluarsa('and ujian_id=$1', [id]);
  return q(`select s.id, s.percobaan, s.status, s.mulai_at, s.batas_at, s.selesai_at, s.pelanggaran, s.nilai, s.benar, s.last_seen,
      jsonb_array_length(s.urutan) jumlah, (select count(*)::int from jsonb_object_keys(s.jawaban)) dijawab,
      w.nama, w.email, (select count(*)::int from cbt_tka.log_pelanggaran l where l.sesi_id=s.id) total_langgar,
      (select jenis from cbt_tka.log_pelanggaran l where l.sesi_id=s.id order by l.id desc limit 1) pelanggaran_terakhir
    from cbt_tka.sesi s join cbt_tka.siswa w on w.id=s.siswa_id where s.ujian_id=$1 order by w.nama, s.percobaan`, [id]);
});

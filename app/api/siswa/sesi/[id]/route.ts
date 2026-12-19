import { handle, bad } from '@/lib/api';
import { q, one } from '@/lib/db';
import { requireSiswa } from '@/lib/auth';
import { selesaikanSesi, type SesiRow } from '@/lib/exam';
import type { Soal } from '@/lib/types';

type Ctx = { params: Promise<{ id: string }> };

async function milik(id: number, siswaId: number) {
  const s = await one<SesiRow & { maks_pelanggaran: number }>(`select s.*, u.maks_pelanggaran from cbt_tka.sesi s join cbt_tka.ujian u on u.id=s.ujian_id where s.id=$1 and s.siswa_id=$2`, [id, siswaId]);
  if (!s) throw bad('Sesi tidak ditemukan');
  if (s.status !== 'selesai' && new Date(s.batas_at).getTime() <= Date.now()) {
    const f = await selesaikanSesi(id);
    return { ...s, ...f! };
  }
  return s;
}
const sisa = (s: SesiRow) => Math.max(0, Math.floor((new Date(s.batas_at).getTime() - Date.now()) / 1000));

/** Soal untuk dikerjakan: TANPA kunci & pembahasan. */
export const GET = handle(async (_: Request, { params }: Ctx) => {
  const me = await requireSiswa();
  const s = await milik(Number((await params).id), me.id);
  const u = await one<any>('select u.nama, u.jenjang, u.maks_pelanggaran, u.tampil_nilai, m.nama mapel from cbt_tka.ujian u left join cbt_tka.mapel m on m.id=u.mapel_id where u.id=$1', [s.ujian_id]);
  if (s.status === 'selesai') return { status: 'selesai', ujian: u, nilai: u.tampil_nilai ? s.nilai : null };
  const rows = await q<Soal>('select id, tipe, stimulus, pertanyaan, opsi, label_kategori from cbt_tka.soal where id = any($1)', [s.urutan.map((x) => x.soal_id)]);
  const map = new Map(rows.map((r) => [r.id, r]));
  const soal = s.urutan.map((x) => {
    const r = map.get(x.soal_id); if (!r) return null;
    const byId = new Map(r.opsi.map((o) => [o.id, o]));
    const opsi = x.opsi.map((id) => byId.get(id)).filter(Boolean);
    return { id: r.id, tipe: r.tipe, stimulus: r.stimulus, pertanyaan: r.pertanyaan, opsi, label_kategori: r.label_kategori };
  }).filter(Boolean);
  await q('update cbt_tka.sesi set last_seen=now() where id=$1', [s.id]);
  return { status: s.status, ujian: u, soal, jawaban: s.jawaban, ragu: s.ragu, sisa: sisa(s), pelanggaran: s.pelanggaran, maks: s.maks_pelanggaran, siswa: { nama: me.nama, email: me.email } };
});

/** aksi: jawab | ragu | ping | langgar | selesai */
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const me = await requireSiswa();
  const id = Number((await params).id);
  const b = await req.json();
  const s = await milik(id, me.id);
  if (s.status === 'selesai') return { status: 'selesai' };
  if (b.aksi === 'ping') {
    await q('update cbt_tka.sesi set last_seen=now() where id=$1', [id]);
    return { status: s.status, sisa: sisa(s), pelanggaran: s.pelanggaran };
  }
  if (b.aksi === 'langgar') {
    const jenis = String(b.jenis || 'lainnya').slice(0, 40);
    await q('insert into cbt_tka.log_pelanggaran(sesi_id, jenis, detail) values ($1,$2,$3)', [id, jenis, String(b.detail || '').slice(0, 300)]);
    const r = await one<{ pelanggaran: number; status: string }>(`update cbt_tka.sesi set pelanggaran = pelanggaran + 1,
        status = case when $2::int > 0 and pelanggaran + 1 >= $2::int then 'terkunci' else status end, last_seen=now()
      where id=$1 returning pelanggaran, status`, [id, s.maks_pelanggaran]);
    return { ...r, maks: s.maks_pelanggaran };
  }
  if (s.status === 'terkunci') return { status: 'terkunci', pelanggaran: s.pelanggaran };
  if (b.aksi === 'jawab') {
    const sid = String(Number(b.soal_id));
    if (!s.urutan.some((x) => String(x.soal_id) === sid)) throw bad('Soal bukan bagian ujian ini');
    const v = b.jawaban;
    if (v == null || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length))
      await q('update cbt_tka.sesi set jawaban = jawaban - $2::text, last_seen=now() where id=$1', [id, sid]);
    else await q('update cbt_tka.sesi set jawaban = jsonb_set(jawaban, array[$2::text], $3::jsonb), last_seen=now() where id=$1', [id, sid, JSON.stringify(v)]);
    return { ok: true, sisa: sisa(s) };
  }
  if (b.aksi === 'ragu') {
    await q('update cbt_tka.sesi set ragu=$2, last_seen=now() where id=$1', [id, JSON.stringify((b.ragu || []).map(Number))]);
    return { ok: true };
  }
  if (b.aksi === 'selesai') {
    const f = await selesaikanSesi(id);
    const u = await one<{ tampil_nilai: boolean }>('select tampil_nilai from cbt_tka.ujian where id=$1', [s.ujian_id]);
    return { status: 'selesai', nilai: u?.tampil_nilai ? f?.nilai : null };
  }
  throw bad('Aksi tidak dikenal');
});

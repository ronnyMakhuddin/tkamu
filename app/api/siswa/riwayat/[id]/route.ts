import { handle, bad } from '@/lib/api';
import { q, one } from '@/lib/db';
import { requireSiswa } from '@/lib/auth';
import { buatPembahasan, aiTersedia } from '@/lib/ai';
import { nilaiSoal } from '@/lib/scoring';
import type { SesiRow } from '@/lib/exam';
import type { Soal } from '@/lib/types';

type Ctx = { params: Promise<{ id: string }> };
export const maxDuration = 60;

async function ambil(id: number, siswaId: number) {
  const s = await one<SesiRow & { ujian: string; tampil_nilai: boolean; tampil_pembahasan: boolean; skor_parsial: boolean }>(`select s.*, u.nama ujian, u.tampil_nilai, u.tampil_pembahasan, u.skor_parsial
    from cbt_tka.sesi s join cbt_tka.ujian u on u.id=s.ujian_id where s.id=$1 and s.siswa_id=$2`, [id, siswaId]);
  if (!s) throw bad('Riwayat tidak ditemukan');
  if (s.status !== 'selesai') throw bad('Ujian belum selesai');
  return s;
}

/** Tinjauan hasil: kunci & pembahasan hanya bila pengaturan ujian mengizinkan. */
export const GET = handle(async (_: Request, { params }: Ctx) => {
  const me = await requireSiswa();
  const s = await ambil(Number((await params).id), me.id);
  const tampil = s.tampil_pembahasan;
  const soal = await q<Soal>('select s.*, m.nama mapel from cbt_tka.soal s left join cbt_tka.mapel m on m.id=s.mapel_id where s.id = any($1)', [s.urutan.map((x) => x.soal_id)]);
  const map = new Map(soal.map((x) => [x.id, x]));
  const items = s.urutan.map((u, i) => {
    const so = map.get(u.soal_id); if (!so) return null;
    const j = s.jawaban[String(so.id)] ?? null;
    return {
      no: i + 1, id: so.id, tipe: so.tipe, stimulus: so.stimulus, pertanyaan: so.pertanyaan, opsi: so.opsi, label_kategori: so.label_kategori,
      jawaban: j, skor: tampil || s.tampil_nilai ? nilaiSoal(so.tipe, so.kunci, j, s.skor_parsial) : null,
      kunci: tampil ? so.kunci : null, pembahasan: tampil ? so.pembahasan : null,
    };
  }).filter(Boolean);
  return {
    sesi: { id: s.id, percobaan: s.percobaan, ujian: s.ujian, mulai_at: s.mulai_at, selesai_at: s.selesai_at, nilai: s.tampil_nilai ? s.nilai : null, benar: s.tampil_nilai ? s.benar : null, pelanggaran: s.pelanggaran },
    tampil_pembahasan: tampil, ai: aiTersedia(), items,
  };
});

/** Minta pembahasan AI untuk satu soal (disimpan agar siswa lain tidak perlu menunggu). */
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const me = await requireSiswa();
  const s = await ambil(Number((await params).id), me.id);
  if (!s.tampil_pembahasan) throw bad('Pembahasan tidak dibuka untuk ujian ini');
  const { soal_id } = await req.json();
  if (!s.urutan.some((x) => x.soal_id === Number(soal_id))) throw bad('Soal bukan bagian ujian ini');
  const so = await one<Soal>('select s.*, m.nama mapel from cbt_tka.soal s left join cbt_tka.mapel m on m.id=s.mapel_id where s.id=$1', [Number(soal_id)]);
  if (!so) throw bad('Soal tidak ditemukan');
  if (so.pembahasan) return { pembahasan: so.pembahasan };
  const text = await buatPembahasan(so);
  await q("update cbt_tka.soal set pembahasan=$2 where id=$1 and pembahasan=''", [so.id, text]);
  return { pembahasan: text };
});

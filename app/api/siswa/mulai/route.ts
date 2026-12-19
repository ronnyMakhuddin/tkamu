import { handle, bad } from '@/lib/api';
import { q, one } from '@/lib/db';
import { requireSiswa } from '@/lib/auth';
import { shuffle } from '@/lib/exam';
import type { Opsi } from '@/lib/types';

export const POST = handle(async (req: Request) => {
  const me = await requireSiswa();
  const { ujian_id, token } = await req.json();
  const u = await one<any>('select * from cbt_tka.ujian where id=$1 and aktif', [Number(ujian_id)]);
  if (!u) throw bad('Ujian tidak tersedia');
  const ada = await one<{ id: number; status: string }>('select id, status from cbt_tka.sesi where ujian_id=$1 and siswa_id=$2', [u.id, me.id]);
  if (ada?.status === 'selesai') throw bad('Kamu sudah menyelesaikan ujian ini');
  if (String(token || '').trim().toUpperCase() !== u.token) throw bad('Token ujian salah');
  if (ada) return { sesi_id: ada.id };
  const now = Date.now();
  if (u.mulai && new Date(u.mulai).getTime() > now) throw bad('Ujian belum dimulai');
  if (u.selesai && new Date(u.selesai).getTime() <= now) throw bad('Waktu ujian sudah berakhir');
  const soal = await q<{ id: number; tipe: string; opsi: Opsi[] }>('select s.id, s.tipe, s.opsi from cbt_tka.ujian_soal x join cbt_tka.soal s on s.id=x.soal_id where x.ujian_id=$1 order by x.urutan', [u.id]);
  if (!soal.length) throw bad('Ujian belum berisi soal');
  const list = u.acak_soal ? shuffle(soal) : soal;
  const urutan = list.map((s) => ({ soal_id: s.id, opsi: (u.acak_opsi && s.tipe !== 'kategori' ? shuffle(s.opsi) : s.opsi).map((o) => o.id) }));
  let batas = now + u.durasi_menit * 60_000;
  if (u.selesai) batas = Math.min(batas, new Date(u.selesai).getTime());
  const s = await one<{ id: number }>(`insert into cbt_tka.sesi(ujian_id, siswa_id, batas_at, urutan) values ($1,$2,$3,$4)
    on conflict (ujian_id, siswa_id) do update set ujian_id=excluded.ujian_id returning id`, [u.id, me.id, new Date(batas).toISOString(), JSON.stringify(urutan)]);
  return { sesi_id: s!.id };
});

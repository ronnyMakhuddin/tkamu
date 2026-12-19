import { handle, bad } from '@/lib/api';
import { q } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

export const GET = handle(async () => {
  await requireAdmin();
  return q(`select m.*, (select count(*)::int from cbt_tka.soal s where s.mapel_id=m.id) jumlah_soal from cbt_tka.mapel m order by jenjang, nama`);
});
export const POST = handle(async (req: Request) => {
  await requireAdmin();
  const { nama, jenjang } = await req.json();
  if (!String(nama || '').trim()) throw bad('Nama mapel wajib diisi');
  const [r] = await q('insert into cbt_tka.mapel(nama, jenjang) values ($1,$2) on conflict (nama, jenjang) do update set nama=excluded.nama returning *', [String(nama).trim(), jenjang]);
  return r;
});
export const DELETE = handle(async (req: Request) => {
  await requireAdmin();
  const id = Number(new URL(req.url).searchParams.get('id'));
  await q('delete from cbt_tka.mapel where id=$1', [id]);
  return { ok: true };
});

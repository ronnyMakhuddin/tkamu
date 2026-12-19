import { handle } from '@/lib/api';
import { q, one } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { cleanSoal } from '@/lib/soal';

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_: Request, { params }: Ctx) => {
  await requireAdmin();
  return one('select s.*, m.nama mapel from cbt_tka.soal s left join cbt_tka.mapel m on m.id=s.mapel_id where s.id=$1', [Number((await params).id)]);
});
export const PUT = handle(async (req: Request, { params }: Ctx) => {
  await requireAdmin();
  const s = cleanSoal(await req.json());
  return one(`update cbt_tka.soal set mapel_id=$2, jenjang=$3, tipe=$4, stimulus=$5, pertanyaan=$6, opsi=$7, kunci=$8, label_kategori=$9, bobot=$10, pembahasan=$11, updated_at=now() where id=$1 returning *`,
    [Number((await params).id), s.mapel_id, s.jenjang, s.tipe, s.stimulus, s.pertanyaan, JSON.stringify(s.opsi), JSON.stringify(s.kunci), JSON.stringify(s.label_kategori), s.bobot, s.pembahasan]);
});
export const DELETE = handle(async (_: Request, { params }: Ctx) => {
  await requireAdmin();
  await q('delete from cbt_tka.soal where id=$1', [Number((await params).id)]);
  return { ok: true };
});

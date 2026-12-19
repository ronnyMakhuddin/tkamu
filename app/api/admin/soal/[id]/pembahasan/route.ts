import { handle, bad } from '@/lib/api';
import { one, q } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { buatPembahasan } from '@/lib/ai';
import type { Soal } from '@/lib/types';

export const maxDuration = 60;

/** Admin: buat pembahasan dengan AI. Body { simpan?: boolean, soal?: data editor yang belum disimpan } */
export const POST = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const id = Number((await params).id);
  const body = await req.json().catch(() => ({}));
  const s = body.soal ?? (id ? await one<Soal>('select s.*, m.nama mapel from cbt_tka.soal s left join cbt_tka.mapel m on m.id=s.mapel_id where s.id=$1', [id]) : null);
  if (!s) throw bad('Soal tidak ditemukan');
  const text = await buatPembahasan(s);
  if (body.simpan && id) await q('update cbt_tka.soal set pembahasan=$2 where id=$1', [id, text]);
  return { pembahasan: text };
});

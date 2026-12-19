import { handle } from '@/lib/api';
import { q, one } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { cleanSoal } from '@/lib/soal';

export const GET = handle(async (req: Request) => {
  await requireAdmin();
  const sp = new URL(req.url).searchParams;
  const w: string[] = []; const p: unknown[] = [];
  const add = (cond: string, v: unknown) => { p.push(v); w.push(cond.replace('?', `$${p.length}`)); };
  if (sp.get('jenjang')) add('s.jenjang=?', sp.get('jenjang'));
  if (sp.get('mapel_id')) add('s.mapel_id=?', Number(sp.get('mapel_id')));
  if (sp.get('tipe')) add('s.tipe=?', sp.get('tipe'));
  if (sp.get('cari')) { p.push(`%${sp.get('cari')}%`); w.push(`(s.pertanyaan ilike $${p.length} or s.stimulus ilike $${p.length})`); }
  const where = w.length ? 'where ' + w.join(' and ') : '';
  const limit = Math.min(Number(sp.get('limit')) || 50, 500), offset = Number(sp.get('offset')) || 0;
  const rows = await q(`select s.*, m.nama mapel from cbt_tka.soal s left join cbt_tka.mapel m on m.id=s.mapel_id ${where} order by s.id desc limit ${limit} offset ${offset}`, p);
  const total = await one<{ n: number }>(`select count(*)::int n from cbt_tka.soal s ${where}`, p);
  return { rows, total: total?.n ?? 0 };
});

export const POST = handle(async (req: Request) => {
  await requireAdmin();
  const s = cleanSoal(await req.json());
  return one(`insert into cbt_tka.soal(mapel_id, jenjang, tipe, stimulus, pertanyaan, opsi, kunci, label_kategori, bobot, pembahasan)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning *`,
    [s.mapel_id, s.jenjang, s.tipe, s.stimulus, s.pertanyaan, JSON.stringify(s.opsi), JSON.stringify(s.kunci), JSON.stringify(s.label_kategori), s.bobot, s.pembahasan]);
});

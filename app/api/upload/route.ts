import { handle, bad } from '@/lib/api';
import { one } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

const OK = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'];

/** Unggah gambar soal (disimpan di Neon). Klien sudah mengecilkan gambar ke WebP. */
export const POST = handle(async (req: Request) => {
  await requireAdmin();
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) throw bad('File tidak ada');
  if (!OK.includes(file.type) || file.type === 'image/svg+xml') throw bad('Format gambar harus PNG, JPG, WEBP, atau GIF');
  if (file.size > 1.5 * 1024 * 1024) throw bad('Ukuran gambar maksimal 1,5 MB');
  const buf = Buffer.from(await file.arrayBuffer());
  const r = await one<{ id: string }>('insert into cbt_tka.images(mime, data) values ($1, $2) returning id', [file.type, '\\x' + buf.toString('hex')]);
  return { id: r!.id, url: `/api/images/${r!.id}` };
});

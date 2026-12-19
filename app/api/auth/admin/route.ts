import bcrypt from 'bcryptjs';
import { handle, bad } from '@/lib/api';
import { one, q } from '@/lib/db';
import { ADMIN_COOKIE, requireAdmin, setCookie, sign } from '@/lib/auth';

export const POST = handle(async (req: Request) => {
  const { username, password } = await req.json();
  const u = String(username || '').trim();
  const p = String(password || '');
  if (!u || !p) throw bad('Isi username dan password');
  let a = await one<{ id: number; nama: string; password_hash: string }>('select * from cbt_tka.admins where username=$1', [u]);
  if (!a) {
    const [{ n }] = await q<{ n: number }>('select count(*)::int n from cbt_tka.admins');
    const du = process.env.ADMIN_USERNAME || 'admin', dp = process.env.ADMIN_PASSWORD || 'admin123';
    if (n === 0 && u === du && p === dp) {
      a = await one('insert into cbt_tka.admins(username, password_hash, nama) values ($1,$2,$3) returning *', [u, await bcrypt.hash(p, 10), 'Administrator']);
    } else throw bad('Username atau password salah');
  } else if (!(await bcrypt.compare(p, a.password_hash))) throw bad('Username atau password salah');
  await setCookie(ADMIN_COOKIE, await sign({ role: 'admin', id: a!.id, nama: a!.nama }));
  return { ok: true };
});

/** Ganti password admin yang sedang login, atau tambah admin baru. */
export const PUT = handle(async (req: Request) => {
  const me = await requireAdmin();
  const { password_lama, password_baru, tambah_username } = await req.json();
  if (String(password_baru || '').length < 6) throw bad('Password baru minimal 6 karakter');
  if (tambah_username) {
    await q('insert into cbt_tka.admins(username, password_hash, nama) values ($1,$2,$1)', [String(tambah_username).trim(), await bcrypt.hash(password_baru, 10)]);
    return { ok: true };
  }
  const a = await one<{ password_hash: string }>('select password_hash from cbt_tka.admins where id=$1', [me.id]);
  if (!a || !(await bcrypt.compare(String(password_lama || ''), a.password_hash))) throw bad('Password lama salah');
  await q('update cbt_tka.admins set password_hash=$1 where id=$2', [await bcrypt.hash(password_baru, 10), me.id]);
  return { ok: true };
});

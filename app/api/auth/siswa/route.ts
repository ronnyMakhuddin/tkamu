import { handle, bad } from '@/lib/api';
import { one, q } from '@/lib/db';
import { setCookie, sign, SISWA_COOKIE } from '@/lib/auth';

const norm = (s: string) => s.trim().replace(/\s+/g, ' ');

export const POST = handle(async (req: Request) => {
  const { email, nama } = await req.json();
  const e = String(email || '').trim().toLowerCase();
  const n = norm(String(nama || ''));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw bad('Format email tidak valid');
  if (n.length < 3) throw bad('Isi nama lengkap (minimal 3 huruf)');
  const sid = crypto.randomUUID();
  let s = await one<{ id: number; nama: string }>('select id, nama from cbt_tka.siswa where email=$1', [e]);
  if (s) {
    // Tanpa pendaftaran: nama lengkap berfungsi sebagai kunci kedua agar email orang lain tidak bisa dipakai.
    if (norm(s.nama).toLowerCase() !== n.toLowerCase()) throw bad('Nama lengkap tidak cocok dengan email ini. Gunakan nama yang sama seperti saat pertama masuk.');
    const aktif = await q<{ id: number }>("select id from cbt_tka.sesi where siswa_id=$1 and status='berlangsung'", [s.id]);
    for (const a of aktif) await q("insert into cbt_tka.log_pelanggaran(sesi_id, jenis, detail) values ($1,'login_ulang','Masuk lagi dari perangkat/peramban lain; sesi lama diputus')", [a.id]);
    await q('update cbt_tka.siswa set session_id=$1, last_login=now() where id=$2', [sid, s.id]);
  } else {
    s = await one('insert into cbt_tka.siswa(email, nama, session_id, last_login) values ($1,$2,$3,now()) returning id, nama', [e, n, sid]);
  }
  await setCookie(SISWA_COOKIE, await sign({ role: 'siswa', id: s!.id, sid, nama: s!.nama, email: e }));
  return { ok: true, nama: s!.nama };
});

import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { one } from './db';

const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || 'dev-secret-ganti-di-produksi-cbt-tka-0000');
export const ADMIN_COOKIE = 'cbt_admin';
export const SISWA_COOKIE = 'cbt_siswa';

export type AdminToken = { role: 'admin'; id: number; nama: string };
export type SiswaToken = { role: 'siswa'; id: number; sid: string; nama: string; email: string };

export async function sign(payload: AdminToken | SiswaToken, hours = 12) {
  return new SignJWT(payload as any).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(`${hours}h`).sign(secret());
}

export async function verify<T>(token?: string): Promise<T | null> {
  if (!token) return null;
  try { return (await jwtVerify(token, secret())).payload as T; } catch { return null; }
}

export async function setCookie(name: string, value: string, hours = 12) {
  (await cookies()).set(name, value, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: hours * 3600 });
}

export async function getAdmin(): Promise<AdminToken | null> {
  const t = await verify<AdminToken>((await cookies()).get(ADMIN_COOKIE)?.value);
  return t?.role === 'admin' ? t : null;
}

/** Siswa hanya sah bila session_id di cookie sama dengan yang tersimpan (satu perangkat aktif). */
export async function getSiswa(): Promise<SiswaToken | null> {
  const t = await verify<SiswaToken>((await cookies()).get(SISWA_COOKIE)?.value);
  if (t?.role !== 'siswa') return null;
  const row = await one<{ session_id: string }>('select session_id from cbt_tka.siswa where id=$1', [t.id]);
  return row && row.session_id === t.sid ? t : null;
}

export class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }

export async function requireAdmin() { const a = await getAdmin(); if (!a) throw new HttpError(401, 'Silakan login sebagai admin'); return a; }
export async function requireSiswa() { const s = await getSiswa(); if (!s) throw new HttpError(401, 'Sesi login berakhir atau akun dipakai di perangkat lain'); return s; }

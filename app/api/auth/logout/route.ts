import { cookies } from 'next/headers';
import { handle } from '@/lib/api';
import { ADMIN_COOKIE, SISWA_COOKIE } from '@/lib/auth';

export const POST = handle(async () => {
  const c = await cookies();
  c.delete(ADMIN_COOKIE); c.delete(SISWA_COOKIE);
  return { ok: true };
});

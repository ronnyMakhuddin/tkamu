import { NextResponse } from 'next/server';
import { HttpError } from './auth';

export function handle<A extends any[]>(fn: (...args: A) => Promise<unknown>) {
  return async (...args: A) => {
    try {
      const r = await fn(...args);
      return r instanceof Response ? r : NextResponse.json(r ?? { ok: true });
    } catch (e: any) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(e);
      return NextResponse.json({ error: e?.message || 'Terjadi kesalahan server' }, { status: 500 });
    }
  };
}

export const bad = (msg: string) => new HttpError(400, msg);

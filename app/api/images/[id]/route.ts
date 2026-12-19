import { one } from '@/lib/db';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response('Not found', { status: 404 });
  const r = await one<{ mime: string; b64: string }>("select mime, encode(data, 'base64') b64 from cbt_tka.images where id=$1", [id]);
  if (!r) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(r.b64, 'base64'), { headers: { 'Content-Type': r.mime, 'Cache-Control': 'public, max-age=31536000, immutable' } });
}

'use client';
import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import SoalView from '@/components/SoalView';
import Rich from '@/components/Rich';
import { api } from '@/lib/client';
import { fxPop } from '@/lib/fx';
import { tgl } from '@/lib/format';

export default function Tinjau({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState<number | null>(null);
  useEffect(() => { api(`/api/siswa/riwayat/${id}`).then(setD).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <div className="clay p-10 text-center">{err}</div>;
  if (!d) return <div className="clay p-10 text-center">Memuat…</div>;

  async function mintaAI(soalId: number, el: HTMLElement) {
    setBusy(soalId);
    try {
      const r = await api(`/api/siswa/riwayat/${id}`, { body: { soal_id: soalId } });
      setD({ ...d, items: d.items.map((x: any) => (x.id === soalId ? { ...x, pembahasan: r.pembahasan } : x)) });
      fxPop(el, 'kachi');
    } catch (e: any) { alert(e.message); } finally { setBusy(null); }
  }

  const s = d.sesi;
  return (
    <>
      <Link href="/siswa/riwayat" className="btn btn-ghost btn-sm mb-4">← Riwayat</Link>
      <div className="clay p-6 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h2 className="text-2xl font-extrabold">{s.ujian} <span className="chip chip-pri align-middle">Percobaan ke-{s.percobaan}</span></h2><p className="text-sm text-[var(--muted)]">{tgl(s.mulai_at)} – {tgl(s.selesai_at)}</p></div>
        {s.nilai != null && <div className="text-center"><div className="text-5xl font-extrabold text-[var(--pri)]">{Number(s.nilai)}</div><div className="text-xs text-[var(--muted)] font-bold">{s.benar} benar dari {d.items.length}</div></div>}
      </div>
      {!d.tampil_pembahasan && <div className="clay p-6 text-center text-[var(--muted)]">Kunci jawaban dan pembahasan belum dibuka oleh guru.</div>}
      <div className="space-y-4">
        {d.items.map((it: any) => (
          <div key={it.no} className="clay p-5">
            <div className="flex items-center justify-between mb-3"><b>Soal {it.no}</b>
              {it.skor != null && <span className={`chip ${it.skor === 1 ? 'chip-mint' : it.skor > 0 ? 'chip-sun' : 'chip-red'}`}>{it.jawaban == null ? 'Tidak dijawab' : it.skor === 1 ? 'Benar' : it.skor > 0 ? 'Sebagian benar' : 'Salah'}</span>}</div>
            <SoalView s={it} jawaban={it.jawaban} kunci={d.tampil_pembahasan ? it.kunci : undefined} />
            {d.tampil_pembahasan && (
              <div className="mt-4 clay-inset p-4 text-sm">
                <div className="flex items-center justify-between gap-2 mb-1"><b>💡 Pembahasan</b>
                  {!it.pembahasan && d.ai && <button className="btn btn-pink btn-sm" disabled={busy === it.id} onClick={(e) => mintaAI(it.id, e.currentTarget)}>{busy === it.id ? 'AI sedang menulis…' : '✨ Minta pembahasan AI'}</button>}</div>
                {it.pembahasan ? <Rich text={it.pembahasan} /> : <p className="text-[var(--muted)]">Belum ada pembahasan.</p>}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

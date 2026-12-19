'use client';
import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import PageHead from '@/components/PageHead';
import SoalView from '@/components/SoalView';
import Rich from '@/components/Rich';
import { api } from '@/lib/client';
import { JENIS_LANGGAR, tgl } from '@/lib/format';

export default function DetailSesi({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [d, setD] = useState<any>(null);
  useEffect(() => { api(`/api/admin/sesi/${id}`).then(setD); }, [id]);
  if (!d) return <div className="clay p-10">Memuat…</div>;
  const s = d.sesi;
  return (
    <>
      <PageHead title={s.nama} sub={`${s.email} · ${s.ujian} · percobaan ke-${s.percobaan}`}>
        <Link href={`/admin/ujian/${s.ujian_id}/monitor`} className="btn btn-ghost btn-sm">← Monitor</Link>
        <Link href={`/admin/siswa/${s.siswa_id}`} className="btn btn-ghost btn-sm">Riwayat siswa</Link>
      </PageHead>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {[['Status', s.status], ['Nilai', s.nilai ?? '—'], ['Benar', `${s.benar ?? '—'} / ${d.items.length}`], ['Mulai', tgl(s.mulai_at)], ['Selesai', tgl(s.selesai_at)]].map(([l, v]) => (
          <div key={l} className="clay p-4"><div className="text-xs font-bold text-[var(--muted)] uppercase">{l}</div><div className="text-lg font-extrabold mt-1">{v}</div></div>
        ))}
      </div>
      <div className="grid xl:grid-cols-[1fr_340px] gap-6">
        <div className="space-y-4">
          {d.items.map((it: any) => (
            <div key={it.no} className="clay p-5">
              <div className="flex items-center justify-between mb-3"><b>Soal {it.no}</b>
                <span className={`chip ${it.skor === 1 ? 'chip-mint' : it.skor > 0 ? 'chip-sun' : 'chip-red'}`}>{it.jawaban == null ? 'Tidak dijawab' : it.skor === 1 ? 'Benar' : it.skor > 0 ? `Sebagian (${Math.round(it.skor * 100)}%)` : 'Salah'}</span></div>
              <SoalView s={it.soal} jawaban={it.jawaban} kunci={it.soal.kunci} />
              {it.soal.pembahasan && <details className="mt-3 clay-inset p-3 text-sm"><summary className="font-bold cursor-pointer">💡 Pembahasan</summary><Rich text={it.soal.pembahasan} /></details>}
            </div>
          ))}
        </div>
        <div className="clay p-5 h-fit xl:sticky xl:top-6">
          <h3 className="font-extrabold mb-3">🚨 Log pelanggaran ({d.log.length})</h3>
          {!d.log.length && <p className="text-sm text-[var(--muted)]">Bersih, tidak ada pelanggaran.</p>}
          <div className="space-y-2 max-h-[60vh] overflow-y-auto">{d.log.map((l: any, i: number) => (
            <div key={i} className="clay-sm px-3 py-2 text-sm"><b>{JENIS_LANGGAR[l.jenis] || l.jenis}</b><div className="text-xs text-[var(--muted)]">{tgl(l.at)}{l.detail ? ` · ${l.detail}` : ''}</div></div>
          ))}</div>
        </div>
      </div>
    </>
  );
}

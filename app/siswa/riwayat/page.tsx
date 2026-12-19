'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { tgl } from '@/lib/format';

export default function Riwayat() {
  const [rows, setRows] = useState<any[] | null>(null);
  useEffect(() => { api('/api/siswa/riwayat').then(setRows); }, []);
  return (
    <>
      <h2 className="text-2xl font-extrabold mb-4">Riwayat pengerjaan</h2>
      {rows === null && <div className="clay p-10 text-center">Memuat…</div>}
      <div className="space-y-3">
        {rows?.map((r) => {
          const isi = (
            <>
              <div><b>{r.ujian}</b> <span className="chip chip-pri ml-1">Percobaan ke-{r.percobaan}</span><div className="flex flex-wrap gap-1.5 mt-1"><span className="chip chip-gray">{r.jenjang}</span>{r.mapel && <span className="chip chip-gray">{r.mapel}</span>}<span className="chip chip-gray">{tgl(r.mulai_at)}</span></div></div>
              <div className="flex items-center gap-3">
                <span className={`chip ${r.status === 'selesai' ? 'chip-mint' : r.status === 'terkunci' ? 'chip-red' : 'chip-sun'}`}>{r.status}</span>
                <span className="text-3xl font-extrabold">{r.nilai != null ? Number(r.nilai) : ''}</span>
              </div>
            </>
          );
          return r.status === 'selesai'
            ? <Link key={r.id} href={`/siswa/riwayat/${r.id}`} className="clay p-5 flex flex-wrap items-center justify-between gap-3 hover:-translate-y-0.5 transition">{isi}</Link>
            : <Link key={r.id} href={`/ujian/${r.id}`} className="clay p-5 flex flex-wrap items-center justify-between gap-3">{isi}</Link>;
        })}
        {rows && !rows.length && <div className="clay p-10 text-center text-[var(--muted)]">Kamu belum pernah mengerjakan ujian.</div>}
      </div>
    </>
  );
}

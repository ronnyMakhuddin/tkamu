'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import PageHead from '@/components/PageHead';
import SoalView from '@/components/SoalView';
import { api } from '@/lib/client';
import { JENJANG, TIPE_LABEL } from '@/lib/types';

export default function BankSoal() {
  const [f, setF] = useState({ jenjang: '', mapel_id: '', tipe: '', cari: '' });
  const [data, setData] = useState<{ rows: any[]; total: number }>({ rows: [], total: 0 });
  const [mapel, setMapel] = useState<any[]>([]);
  const [buka, setBuka] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const per = 30;

  useEffect(() => { api('/api/admin/mapel').then(setMapel); }, []);
  function load() {
    const p = new URLSearchParams({ ...f, limit: String(per), offset: String(page * per) });
    api(`/api/admin/soal?${p}`).then(setData);
  }
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [f, page]); // eslint-disable-line

  async function hapus(id: number) {
    if (!confirm('Hapus soal ini? Soal juga terhapus dari ujian yang memakainya.')) return;
    await api(`/api/admin/soal/${id}`, { method: 'DELETE' }); load();
  }

  return (
    <>
      <PageHead title="Bank Soal" sub={`${data.total} soal`}>
        <Link href="/admin/impor" className="btn btn-ghost">📥 Impor</Link>
        <Link href="/admin/soal/baru" className="btn btn-pri">+ Soal baru</Link>
      </PageHead>
      <div className="clay p-4 grid sm:grid-cols-4 gap-3 mb-5">
        <select className="select" value={f.jenjang} onChange={(e) => { setPage(0); setF({ ...f, jenjang: e.target.value, mapel_id: '' }); }}><option value="">Semua jenjang</option>{JENJANG.map((j) => <option key={j}>{j}</option>)}</select>
        <select className="select" value={f.mapel_id} onChange={(e) => { setPage(0); setF({ ...f, mapel_id: e.target.value }); }}><option value="">Semua mapel</option>{mapel.filter((m) => !f.jenjang || m.jenjang === f.jenjang).map((m) => <option key={m.id} value={m.id}>{m.jenjang} · {m.nama}</option>)}</select>
        <select className="select" value={f.tipe} onChange={(e) => { setPage(0); setF({ ...f, tipe: e.target.value }); }}><option value="">Semua tipe</option>{Object.entries(TIPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input className="input" placeholder="Cari teks soal…" value={f.cari} onChange={(e) => { setPage(0); setF({ ...f, cari: e.target.value }); }} />
      </div>
      <div className="space-y-3">
        {data.rows.map((s) => (
          <div key={s.id} className="clay p-4">
            <div className="flex flex-wrap items-center gap-2 justify-between">
              <button className="flex flex-wrap items-center gap-2 text-left flex-1 min-w-0" onClick={() => setBuka(buka === s.id ? null : s.id)}>
                <span className="font-black text-[var(--muted)]">#{s.id}</span>
                <span className="chip chip-pri">{s.jenjang}</span>
                {s.mapel && <span className="chip chip-gray">{s.mapel}</span>}
                <span className={`chip ${s.tipe === 'pg' ? 'chip-mint' : s.tipe === 'mcma' ? 'chip-sun' : 'chip-pink'}`}>{TIPE_LABEL[s.tipe as keyof typeof TIPE_LABEL]}</span>
                {s.pembahasan && <span className="chip chip-gray">💡 pembahasan</span>}
                <span className="truncate text-sm flex-1 min-w-[200px]">{s.pertanyaan.replace(/!\[[^\]]*\]\([^)]*\)/g, '🖼️').slice(0, 120)}</span>
              </button>
              <div className="flex gap-2">
                <Link href={`/admin/soal/${s.id}`} className="btn btn-ghost btn-sm">✏️ Sunting</Link>
                <button className="btn btn-ghost btn-sm text-[var(--red)]" onClick={() => hapus(s.id)}>Hapus</button>
              </div>
            </div>
            {buka === s.id && <div className="mt-4 border-t border-[var(--line)] pt-4"><SoalView s={s} kunci={s.kunci} /></div>}
          </div>
        ))}
        {!data.rows.length && <div className="clay p-10 text-center text-[var(--muted)]">Belum ada soal. Buat baru atau impor dari Excel.</div>}
      </div>
      {data.total > per && (
        <div className="flex justify-center gap-3 mt-6">
          <button className="btn btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage(page - 1)}>← Sebelumnya</button>
          <span className="font-bold self-center">{page + 1} / {Math.ceil(data.total / per)}</span>
          <button className="btn btn-ghost btn-sm" disabled={(page + 1) * per >= data.total} onClick={() => setPage(page + 1)}>Berikutnya →</button>
        </div>
      )}
    </>
  );
}

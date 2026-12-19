'use client';
import { useEffect, useState } from 'react';
import PageHead from '@/components/PageHead';
import { api } from '@/lib/client';
import { JENJANG } from '@/lib/types';

const SARAN: Record<string, string[]> = {
  SD: ['Bahasa Indonesia', 'Matematika'],
  SMP: ['Bahasa Indonesia', 'Matematika'],
  SMA: ['Bahasa Indonesia', 'Matematika', 'Bahasa Inggris', 'Fisika', 'Kimia', 'Biologi', 'Ekonomi', 'Sosiologi', 'Geografi', 'Sejarah', 'PPKn', 'Matematika Tingkat Lanjut'],
};

export default function Mapel() {
  const [rows, setRows] = useState<any[]>([]);
  const [f, setF] = useState({ nama: '', jenjang: 'SD' });
  const load = () => api('/api/admin/mapel').then(setRows);
  useEffect(() => { load(); }, []);
  async function tambah(nama = f.nama, jenjang = f.jenjang) {
    if (!nama.trim()) return;
    await api('/api/admin/mapel', { body: { nama, jenjang } }); setF({ ...f, nama: '' }); load();
  }
  async function hapus(id: number) { if (confirm('Hapus mapel? Soal tetap ada tanpa mapel.')) { await api(`/api/admin/mapel?id=${id}`, { method: 'DELETE' }); load(); } }
  return (
    <>
      <PageHead title="Mata Pelajaran" sub="Kelompokkan soal per jenjang dan mapel" />
      <div className="clay p-5 flex flex-wrap gap-3 mb-6">
        <select className="select !w-32" value={f.jenjang} onChange={(e) => setF({ ...f, jenjang: e.target.value })}>{JENJANG.map((j) => <option key={j}>{j}</option>)}</select>
        <input className="input flex-1 min-w-[200px]" placeholder="Nama mapel" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && tambah()} />
        <button className="btn btn-pri" onClick={() => tambah()}>+ Tambah</button>
        <div className="w-full flex flex-wrap gap-2 text-sm">
          <span className="text-[var(--muted)] self-center">Saran TKA {f.jenjang}:</span>
          {SARAN[f.jenjang].filter((n) => !rows.some((r) => r.jenjang === f.jenjang && r.nama === n)).map((n) => (
            <button key={n} className="chip chip-pri hover:brightness-95" onClick={() => tambah(n, f.jenjang)}>+ {n}</button>
          ))}
        </div>
      </div>
      <div className="grid md:grid-cols-3 gap-5">
        {JENJANG.map((j) => (
          <div key={j} className="clay p-5">
            <h3 className="font-extrabold mb-3">{j}</h3>
            <div className="space-y-2">
              {rows.filter((r) => r.jenjang === j).map((r) => (
                <div key={r.id} className="clay-sm px-4 py-2.5 flex items-center justify-between">
                  <div><b>{r.nama}</b><div className="text-xs text-[var(--muted)]">{r.jumlah_soal} soal</div></div>
                  <button className="text-[var(--red)] text-sm font-bold" onClick={() => hapus(r.id)}>Hapus</button>
                </div>
              ))}
              {!rows.some((r) => r.jenjang === j) && <p className="text-sm text-[var(--muted)]">Belum ada.</p>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

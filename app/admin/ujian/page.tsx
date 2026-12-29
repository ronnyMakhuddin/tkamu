'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import PageHead from '@/components/PageHead';
import { api } from '@/lib/client';
import { JENJANG } from '@/lib/types';

export default function Ujian() {
  const [rows, setRows] = useState<any[]>([]);
  const [mapel, setMapel] = useState<any[]>([]);
  const [f, setF] = useState({ nama: '', jenjang: 'SD', mapel_id: '', durasi_menit: 60 });
  const router = useRouter();
  const load = () => api('/api/admin/ujian').then(setRows);
  useEffect(() => { load(); api('/api/admin/mapel').then(setMapel); }, []);

  async function buat() {
    try { const u = await api('/api/admin/ujian', { body: f }); router.push(`/admin/ujian/${u.id}`); } catch (e: any) { alert(e.message); }
  }
  async function toggle(u: any) { await api(`/api/admin/ujian/${u.id}`, { method: 'PUT', body: { aktif: !u.aktif } }); load(); }

  return (
    <>
      <PageHead title="Ujian & Monitor" sub="Atur paket ujian dan pantau peserta" />
      <div className="clay p-5 grid sm:grid-cols-[1fr_120px_1fr_120px_auto] gap-3 mb-6">
        <input className="input" placeholder="Nama ujian, mis. TKA Matematika SD 2026" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} />
        <select className="select" value={f.jenjang} onChange={(e) => setF({ ...f, jenjang: e.target.value, mapel_id: '' })}>{JENJANG.map((j) => <option key={j}>{j}</option>)}</select>
        <select className="select" value={f.mapel_id} onChange={(e) => setF({ ...f, mapel_id: e.target.value })}><option value="">Mapel (opsional)</option>{mapel.filter((m) => m.jenjang === f.jenjang).map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}</select>
        <input className="input" type="number" min={1} value={f.durasi_menit} onChange={(e) => setF({ ...f, durasi_menit: Number(e.target.value) })} title="Durasi (menit)" />
        <button className="btn btn-pri" onClick={buat}>+ Buat</button>
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {rows.map((u) => (
          <div key={u.id} className="clay p-5 flex flex-col">
            <div className="flex items-start justify-between gap-2">
              <div><h3 className="font-extrabold text-lg leading-tight">{u.nama}</h3>
                <div className="flex flex-wrap gap-1.5 mt-2"><span className="chip chip-pri">{u.jenjang}</span>{u.mapel && <span className="chip chip-gray">{u.mapel}</span>}<span className="chip chip-gray">⏱ {u.durasi_menit} mnt</span></div></div>
              <button onClick={() => toggle(u)} className={`chip ${u.aktif ? 'chip-mint' : 'chip-gray'} cursor-pointer`}>{u.aktif ? '● Aktif' : '○ Nonaktif'}</button>
            </div>
            <div className="clay-inset mt-4 p-3 flex items-center justify-between"><span className="text-xs text-[var(--muted)] font-bold">BOLEH DIULANG</span><span className="font-black text-[var(--pri-d)]">{u.maks_percobaan > 0 ? `maks ${u.maks_percobaan}×` : 'tanpa batas'}</span></div>
            <div className="grid grid-cols-3 text-center mt-4 text-sm">
              <div><div className="font-extrabold text-xl">{u.jumlah_soal}</div><div className="text-[var(--muted)] text-xs">soal</div></div>
              <div><div className="font-extrabold text-xl">{u.peserta}</div><div className="text-[var(--muted)] text-xs">peserta</div></div>
              <div><div className="font-extrabold text-xl text-[var(--pri)]">{u.aktif_now}</div><div className="text-[var(--muted)] text-xs">sedang ujian</div></div>
            </div>
            <div className="flex flex-wrap gap-2 mt-5">
              <Link href={`/pratinjau/${u.id}`} target="_blank" className="btn btn-ghost btn-sm flex-1">👁️ Pratinjau</Link>
              <Link href={`/admin/ujian/${u.id}`} className="btn btn-ghost btn-sm flex-1">⚙️ Atur</Link>
              <Link href={`/admin/ujian/${u.id}/monitor`} className="btn btn-pri btn-sm flex-1">📡 Monitor & Hasil</Link>
            </div>
          </div>
        ))}
      </div>
      {!rows.length && <div className="clay p-10 text-center text-[var(--muted)]">Belum ada ujian.</div>}
    </>
  );
}

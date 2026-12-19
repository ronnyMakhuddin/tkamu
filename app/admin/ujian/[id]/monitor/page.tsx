'use client';
import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import PageHead from '@/components/PageHead';
import { api } from '@/lib/client';
import { JENIS_LANGGAR, tgl } from '@/lib/format';

const ST: Record<string, string> = { berlangsung: 'chip-sun', terkunci: 'chip-red', selesai: 'chip-mint' };

export default function Monitor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [u, setU] = useState<any>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [auto, setAuto] = useState(true);
  const [cari, setCari] = useState('');
  const load = () => api(`/api/admin/ujian/${id}/monitor`).then(setRows).catch(() => {});
  useEffect(() => { api(`/api/admin/ujian/${id}`).then(setU); load(); }, [id]); // eslint-disable-line
  useEffect(() => { if (!auto) return; const t = setInterval(load, 5000); return () => clearInterval(t); }, [auto, id]); // eslint-disable-line

  async function aksi(sid: number, a: string) {
    let menit;
    if (a === 'tambah_waktu') { menit = prompt('Tambah berapa menit?', '10'); if (!menit) return; }
    if (a === 'reset' && !confirm('Hapus percobaan ini beserta jawabannya? Riwayat percobaan ini akan hilang.')) return;
    if (a === 'selesai' && !confirm('Paksa selesaikan ujian siswa ini?')) return;
    await api(`/api/admin/sesi/${sid}`, { body: { aksi: a, menit } }); load();
  }

  async function ekspor() {
    const X = await import('xlsx');
    const data = rows.map((r, i) => ({ No: i + 1, Nama: r.nama, Email: r.email, Percobaan: r.percobaan, Status: r.status, Dijawab: `${r.dijawab}/${r.jumlah}`, Benar: r.benar ?? '', Nilai: r.nilai ?? '', Pelanggaran: r.total_langgar, Mulai: tgl(r.mulai_at), Selesai: tgl(r.selesai_at) }));
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.json_to_sheet(data), 'Hasil');
    X.writeFile(wb, `hasil-${(u?.nama || 'ujian').replace(/\W+/g, '-')}.xlsx`);
  }

  const list = rows.filter((r) => !cari || (r.nama + r.email).toLowerCase().includes(cari.toLowerCase()));
  const sel = rows.filter((r) => r.status === 'selesai');
  const rata = sel.length ? (sel.reduce((a, r) => a + Number(r.nilai), 0) / sel.length).toFixed(1) : '—';
  const online = (r: any) => r.status !== 'selesai' && Date.now() - new Date(r.last_seen).getTime() < 45000;

  return (
    <>
      <PageHead title={`Monitor: ${u?.nama ?? ''}`} sub={u ? `${u.jenjang} · ${u.durasi_menit} menit · ${u.maks_percobaan > 0 ? `maks ${u.maks_percobaan}× ulang` : 'boleh diulang tanpa batas'}` : ''}>
        <label className="btn btn-ghost btn-sm"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="accent-[var(--pri)]" /> Segarkan otomatis</label>
        <button className="btn btn-sun btn-sm" onClick={ekspor}>⬇️ Ekspor Excel</button>
        <Link href={`/admin/ujian/${id}`} className="btn btn-ghost btn-sm">⚙️ Atur</Link>
      </PageHead>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {[['Peserta', new Set(rows.map((r) => r.email)).size], ['Sedang ujian', rows.filter((r) => r.status === 'berlangsung').length], ['Terkunci', rows.filter((r) => r.status === 'terkunci').length], ['Selesai', sel.length], ['Rata-rata', rata]].map(([l, v]) => (
          <div key={l as string} className="clay p-4"><div className="text-xs font-bold text-[var(--muted)] uppercase">{l}</div><div className="text-3xl font-extrabold mt-1">{v}</div></div>
        ))}
      </div>
      <input className="input mb-3 max-w-sm" placeholder="Cari peserta…" value={cari} onChange={(e) => setCari(e.target.value)} />
      <div className="overflow-x-auto">
        <table className="table text-sm">
          <thead><tr><th>Peserta</th><th>Ke-</th><th>Status</th><th>Progres</th><th>Pelanggaran</th><th>Nilai</th><th>Aksi</th></tr></thead>
          <tbody>{list.map((r) => (
            <tr key={r.id}>
              <td><div className="flex items-center gap-2"><span className={`w-2.5 h-2.5 rounded-full ${online(r) ? 'bg-[var(--mint)]' : 'bg-[var(--line)]'}`} title={online(r) ? 'Online' : 'Offline'} />
                <div><b>{r.nama}</b><div className="text-xs text-[var(--muted)]">{r.email}</div></div></div></td>
              <td className="font-extrabold text-center">{r.percobaan}</td>
              <td><span className={`chip ${ST[r.status]}`}>{r.status}</span></td>
              <td><div className="w-28 h-2.5 rounded-full bg-[var(--bg2)] overflow-hidden"><div className="h-full bg-[var(--pri)]" style={{ width: `${(r.dijawab / r.jumlah) * 100}%` }} /></div><span className="text-xs text-[var(--muted)]">{r.dijawab}/{r.jumlah}</span></td>
              <td>{r.total_langgar > 0 ? <span className="chip chip-red" title={`Terakhir: ${JENIS_LANGGAR[r.pelanggaran_terakhir] || r.pelanggaran_terakhir} · aktif ${r.pelanggaran}`}>🚨 {r.total_langgar}</span> : <span className="chip chip-gray">0</span>}</td>
              <td className="font-extrabold">{r.nilai ?? '—'}</td>
              <td><div className="flex flex-wrap gap-1.5">
                <Link className="btn btn-ghost btn-sm" href={`/admin/sesi/${r.id}`}>Detail</Link>
                {r.status === 'terkunci' && <button className="btn btn-mint btn-sm" onClick={() => aksi(r.id, 'buka')}>🔓 Buka</button>}
                {r.status !== 'selesai' && <button className="btn btn-ghost btn-sm" onClick={() => aksi(r.id, 'tambah_waktu')}>+ Waktu</button>}
                {r.status !== 'selesai' && <button className="btn btn-sun btn-sm" onClick={() => aksi(r.id, 'selesai')}>Selesaikan</button>}
                <button className="btn btn-ghost btn-sm text-[var(--red)]" onClick={() => aksi(r.id, 'reset')}>Hapus</button>
              </div></td>
            </tr>
          ))}</tbody>
        </table>
        {!rows.length && <div className="clay p-10 text-center text-[var(--muted)]">Belum ada peserta. Pastikan ujian berstatus aktif.</div>}
      </div>
    </>
  );
}

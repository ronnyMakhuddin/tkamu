'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import PageHead from '@/components/PageHead';
import { api } from '@/lib/client';
import { tgl } from '@/lib/format';

export default function Siswa() {
  const [rows, setRows] = useState<any[]>([]);
  const [cari, setCari] = useState('');
  useEffect(() => { const t = setTimeout(() => api(`/api/admin/siswa?cari=${encodeURIComponent(cari)}`).then(setRows), 250); return () => clearTimeout(t); }, [cari]);
  return (
    <>
      <PageHead title="Siswa & Riwayat" sub="Siswa terdaftar otomatis saat pertama masuk dengan email + nama lengkap" />
      <input className="input mb-3 max-w-sm" placeholder="Cari nama / email…" value={cari} onChange={(e) => setCari(e.target.value)} />
      <div className="overflow-x-auto">
        <table className="table text-sm">
          <thead><tr><th>Nama</th><th>Email</th><th>Ujian</th><th>Rata-rata</th><th>Pelanggaran</th><th>Login terakhir</th><th></th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}><td className="font-bold">{r.nama}</td><td>{r.email}</td><td>{r.ujian}</td><td className="font-extrabold">{r.rata ?? '—'}</td>
              <td>{r.pelanggaran ? <span className="chip chip-red">{r.pelanggaran}</span> : 0}</td><td>{tgl(r.last_login)}</td>
              <td><Link href={`/admin/siswa/${r.id}`} className="btn btn-ghost btn-sm">Riwayat →</Link></td></tr>
          ))}</tbody>
        </table>
      </div>
      {!rows.length && <div className="clay p-10 text-center text-[var(--muted)]">Belum ada siswa.</div>}
    </>
  );
}

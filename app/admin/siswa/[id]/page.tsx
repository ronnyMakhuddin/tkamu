'use client';
import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PageHead from '@/components/PageHead';
import { api } from '@/lib/client';
import { tgl } from '@/lib/format';

export default function RiwayatSiswa({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [d, setD] = useState<any>(null);
  const router = useRouter();
  useEffect(() => { api(`/api/admin/siswa/${id}`).then(setD); }, [id]);
  if (!d) return <div className="clay p-10">Memuat…</div>;
  async function hapus() { if (confirm('Hapus siswa beserta seluruh riwayatnya?')) { await api(`/api/admin/siswa/${id}`, { method: 'DELETE' }); router.push('/admin/siswa'); } }
  return (
    <>
      <PageHead title={d.siswa.nama} sub={`${d.siswa.email} · terdaftar ${tgl(d.siswa.created_at)}`}>
        <button className="btn btn-red btn-sm" onClick={hapus}>Hapus siswa</button>
      </PageHead>
      <h3 className="font-extrabold mb-3">Riwayat pengerjaan</h3>
      <div className="space-y-3">
        {d.riwayat.map((r: any) => (
          <Link key={r.id} href={`/admin/sesi/${r.id}`} className="clay p-4 flex flex-wrap items-center justify-between gap-3">
            <div><b>{r.ujian}</b> <span className="chip chip-pri ml-1">Percobaan ke-{r.percobaan}</span><div className="flex gap-1.5 mt-1"><span className="chip chip-pri">{r.jenjang}</span>{r.mapel && <span className="chip chip-gray">{r.mapel}</span>}<span className="chip chip-gray">{tgl(r.mulai_at)}</span></div></div>
            <div className="flex items-center gap-3">
              {r.pelanggaran > 0 && <span className="chip chip-red">🚨 {r.pelanggaran}</span>}
              <span className={`chip ${r.status === 'selesai' ? 'chip-mint' : r.status === 'terkunci' ? 'chip-red' : 'chip-sun'}`}>{r.status}</span>
              <span className="text-2xl font-extrabold w-16 text-right">{r.nilai ?? '—'}</span>
            </div>
          </Link>
        ))}
        {!d.riwayat.length && <div className="clay p-8 text-center text-[var(--muted)]">Belum pernah ujian.</div>}
      </div>
    </>
  );
}

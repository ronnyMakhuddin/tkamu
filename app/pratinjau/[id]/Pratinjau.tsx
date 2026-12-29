'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Rich from '@/components/Rich';
import SoalKerja from '@/components/SoalKerja';
import SoalView from '@/components/SoalView';
import { api } from '@/lib/client';
import { terjawab } from '@/lib/scoring';
import type { Soal } from '@/lib/types';

type Data = { ujian: { id: number; nama: string; jenjang: string; mapel: string | null; durasi_menit: number; acak_soal: boolean; acak_opsi: boolean }; soal: Soal[] };

/** Pratinjau ujian untuk admin: tampilan siswa, jawaban hanya disimpan di halaman ini. */
export default function Pratinjau({ id }: { id: string }) {
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState('');
  const [cur, setCur] = useState(0);
  const [jaw, setJaw] = useState<Record<string, any>>({});
  const [kunci, setKunci] = useState(false);
  const [nav, setNav] = useState(false);

  useEffect(() => { api<Data>(`/api/admin/ujian/${id}/pratinjau`).then(setD).catch((e) => setErr(e.message)); }, [id]);

  if (err || (d && !d.soal.length)) return (
    <div className="min-h-screen grid place-items-center p-6"><div className="clay p-8 max-w-md text-center">
      <p className="font-bold">{err || 'Ujian ini belum berisi soal. Pilih soal dulu di pengaturan ujian.'}</p>
      <Link href={d ? `/admin/ujian/${id}` : '/admin/ujian'} className="btn btn-pri mt-5">{d ? 'Pilih soal' : 'Kembali'}</Link>
    </div></div>
  );
  if (!d) return <div className="min-h-screen grid place-items-center"><div className="clay p-8 font-bold">Memuat pratinjau…</div></div>;

  const { ujian: u, soal } = d;
  const s = soal[cur];
  const dijawab = soal.filter((x) => terjawab(x.tipe, jaw[x.id])).length;
  const acak = [u.acak_soal && 'urutan soal', u.acak_opsi && 'pilihan jawaban'].filter(Boolean).join(' dan ');

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 p-3 md:p-4">
        <div className="clay !rounded-[22px] px-4 py-3 flex items-center gap-3 flex-wrap">
          <div className="min-w-0 flex-1 basis-full sm:basis-0"><div className="font-extrabold truncate">{u.nama}</div><div className="text-xs text-[var(--muted)] truncate">{u.jenjang}{u.mapel ? ` · ${u.mapel}` : ''} · {u.durasi_menit} menit</div></div>
          <span className="chip chip-sun">👁️ Pratinjau admin</span>
          <button className={`btn btn-sm ${kunci ? 'btn-mint' : 'btn-ghost'}`} aria-pressed={kunci} onClick={() => setKunci(!kunci)}>🔑 {kunci ? 'Sembunyikan kunci' : 'Tampilkan kunci'}</button>
          <button className="btn btn-ghost btn-sm lg:hidden" onClick={() => setNav(!nav)}>🔢 {dijawab}/{soal.length}</button>
          <Link href={`/admin/ujian/${id}`} className="btn btn-ghost btn-sm">Tutup</Link>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-3 md:px-4 pb-10 grid lg:grid-cols-[1fr_290px] gap-5">
        <div className="space-y-5 min-w-0">
          <section className="clay p-5 md:p-7 fade-in" key={s.id}>
            <SoalKerja s={s} nomor={cur + 1} total={soal.length} jawaban={jaw[s.id]} onJawab={(v) => setJaw((j) => ({ ...j, [s.id]: v }))} />
            <div className="flex flex-wrap items-center justify-between gap-3 mt-8">
              <button className="btn btn-ghost" disabled={cur === 0} onClick={() => setCur(cur - 1)}>← Sebelumnya</button>
              <Link href={`/admin/soal/${s.id}`} target="_blank" className="btn btn-ghost">✏️ Sunting soal</Link>
              <button className="btn btn-pri" disabled={cur === soal.length - 1} onClick={() => setCur(cur + 1)}>Berikutnya →</button>
            </div>
          </section>
          {kunci && (
            <section className="clay p-5 md:p-7">
              <h2 className="font-extrabold mb-4">🔑 Kunci jawaban</h2>
              <SoalView s={{ ...s, stimulus: '', pertanyaan: '' }} jawaban={jaw[s.id]} kunci={s.kunci} />
              <h2 className="font-extrabold mt-6 mb-2">💡 Pembahasan</h2>
              {s.pembahasan ? <Rich text={s.pembahasan} /> : <p className="text-sm text-[var(--muted)]">Belum ada pembahasan.</p>}
            </section>
          )}
        </div>

        <aside className={`${nav ? 'block' : 'hidden'} lg:block`}>
          <div className="clay p-5 lg:sticky lg:top-28">
            <div className="flex items-center justify-between mb-3"><b>Nomor soal</b><span className="text-sm text-[var(--muted)]">{dijawab}/{soal.length}</span></div>
            <div className="grid grid-cols-5 gap-2.5">
              {soal.map((x, i) => (
                <button key={x.id} className="navnum" data-cur={i === cur} data-st={terjawab(x.tipe, jaw[x.id]) ? 'done' : ''} onClick={() => { setCur(i); setNav(false); }}>{i + 1}</button>
              ))}
            </div>
            <p className="text-xs text-[var(--muted)] mt-4">Jawaban di pratinjau tidak disimpan dan tidak masuk hasil ujian.{acak && ` Untuk siswa, ${acak} diacak.`}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

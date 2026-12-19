'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/client';
import { fxPop } from '@/lib/fx';
import { JENJANG } from '@/lib/types';

export default function DaftarUjian() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [jenjang, setJenjang] = useState('');
  const [pilih, setPilih] = useState<any>(null);
  const [token, setToken] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  useEffect(() => { api('/api/siswa/ujian').then(setRows).catch(() => router.replace('/')); setJenjang(localStorage.getItem('cbt_jenjang') || ''); }, [router]);
  const pilihJ = (j: string) => { setJenjang(j); localStorage.setItem('cbt_jenjang', j); };

  async function mulai() {
    setErr(''); setBusy(true);
    try {
      const r = await api('/api/siswa/mulai', { body: { ujian_id: pilih.id, token } });
      fxPop(btn.current);
      // Layar penuh harus diminta langsung dari klik pengguna.
      await document.documentElement.requestFullscreen?.().catch(() => {});
      setTimeout(() => router.push(`/ujian/${r.sesi_id}`), 250);
    } catch (e: any) { setErr(e.message); setBusy(false); }
  }

  const list = (rows || []).filter((u) => !jenjang || u.jenjang === jenjang);
  return (
    <>
      <div className="clay p-5 mb-6">
        <p className="font-extrabold mb-3">Pilih jenjang</p>
        <div className="grid grid-cols-3 gap-3">
          {JENJANG.map((j, i) => (
            <button key={j} className="opt !justify-center !p-4 flex-col !items-center" data-on={jenjang === j} onClick={() => pilihJ(j)}>
              <span className="text-3xl">{['🧒', '🧑', '🧑‍🎓'][i]}</span><span className="font-extrabold">{j}</span>
            </button>
          ))}
        </div>
      </div>
      {rows === null && <div className="clay p-10 text-center">Memuat…</div>}
      <div className="grid md:grid-cols-2 gap-5">
        {list.map((u) => (
          <div key={u.id} className="clay p-5 flex flex-col">
            <div className="flex gap-1.5 mb-2"><span className="chip chip-pri">{u.jenjang}</span>{u.mapel && <span className="chip chip-gray">{u.mapel}</span>}</div>
            <h3 className="font-extrabold text-lg">{u.nama}</h3>
            <p className="text-sm text-[var(--muted)] mt-1">⏱ {u.durasi_menit} menit · {u.jumlah_soal} soal</p>
            {u.keterangan && <p className="text-sm mt-2">{u.keterangan}</p>}
            <div className="mt-auto pt-4">
              {u.sesi_status === 'selesai' ? (
                <div className="flex items-center justify-between"><span className="chip chip-mint">✔ Selesai{u.nilai != null ? ` · Nilai ${Number(u.nilai)}` : ''}</span><Link href={`/siswa/riwayat/${u.sesi_id}`} className="btn btn-ghost btn-sm">Lihat hasil</Link></div>
              ) : (
                <button className="btn btn-pri w-full" onClick={() => { setPilih(u); setToken(''); setErr(''); }}>{u.sesi_id ? '▶ Lanjutkan ujian' : '▶ Mulai ujian'}</button>
              )}
            </div>
          </div>
        ))}
      </div>
      {rows && !list.length && <div className="clay p-10 text-center text-[var(--muted)]">Belum ada ujian aktif{jenjang ? ` untuk ${jenjang}` : ''}.</div>}

      {pilih && (
        <div className="fixed inset-0 z-50 bg-[#2B2D42]/30 backdrop-blur-sm grid place-items-center p-4" onClick={() => setPilih(null)}>
          <div className="clay p-7 w-full max-w-md fade-in" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-extrabold text-xl">{pilih.nama}</h3>
            <ul className="text-sm mt-3 space-y-1.5 text-[var(--muted)]">
              <li>🖥️ Ujian berjalan dalam <b>layar penuh</b>.</li>
              <li>🚫 Jangan pindah tab, membuka aplikasi lain, atau keluar layar penuh. Semua tercatat sebagai pelanggaran.</li>
              <li>🔒 Terlalu banyak pelanggaran membuat ujian terkunci sampai dibuka pengawas.</li>
              <li>💾 Jawaban tersimpan otomatis.</li>
            </ul>
            <label className="label mt-5">Token ujian</label>
            <input className="input text-center font-mono font-black text-2xl tracking-[.4em] uppercase" maxLength={8} value={token} onChange={(e) => setToken(e.target.value.toUpperCase())} autoFocus onKeyDown={(e) => e.key === 'Enter' && mulai()} />
            {err && <div className="chip chip-red !rounded-2xl !py-2 !px-3 w-full mt-3">{err}</div>}
            <div className="flex gap-3 mt-5">
              <button className="btn btn-ghost flex-1" onClick={() => setPilih(null)}>Batal</button>
              <button ref={btn} className="btn btn-pri flex-1" disabled={busy || token.length < 4} onClick={mulai}>{busy ? '…' : 'Mulai'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

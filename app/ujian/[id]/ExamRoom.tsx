'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Rich from '@/components/Rich';
import Credit from '@/components/Credit';
import { api } from '@/lib/client';
import { fxClick, fxFinish, fxPick, fxSwish, fxWarn } from '@/lib/fx';
import { JENIS_LANGGAR } from '@/lib/format';
import { terjawab } from '@/lib/scoring';
import { TIPE_LABEL, type Tipe } from '@/lib/types';

type S = { id: number; tipe: Tipe; stimulus: string; pertanyaan: string; opsi: { id: string; teks: string }[]; label_kategori: [string, string] };
type Data = { status: string; ujian: any; soal: S[]; jawaban: Record<string, any>; ragu: number[]; sisa: number; pelanggaran: number; maks: number; siswa: { nama: string; email: string }; nilai?: number | null };

const fmt = (t: number) => { const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60; return `${h ? `${h}:` : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; };
const fsOk = () => typeof document !== 'undefined' && !!document.fullscreenEnabled;
const isFs = () => !!document.fullscreenElement;

export default function ExamRoom({ id }: { id: number }) {
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState('');
  const [cur, setCur] = useState(0);
  const [jaw, setJaw] = useState<Record<string, any>>({});
  const [ragu, setRagu] = useState<number[]>([]);
  const [sisa, setSisa] = useState(0);
  const [status, setStatus] = useState('berlangsung');
  const [langgar, setLanggar] = useState(0);
  const [toast, setToast] = useState('');
  const [perluFs, setPerluFs] = useState(false);
  const [fokus, setFokus] = useState(true);
  const [konfirm, setKonfirm] = useState(false);
  const [simpan, setSimpan] = useState<'ok' | 'proses' | 'gagal'>('ok');
  const [hasil, setHasil] = useState<{ nilai: number | null } | null>(null);
  const [font, setFont] = useState(1);
  const [nav, setNav] = useState(false);
  const grace = useRef(Date.now() + 2500);
  const lastLog = useRef<Record<string, number>>({});
  const toastEl = useRef<HTMLDivElement>(null);
  const finishBtn = useRef<HTMLButtonElement>(null);
  const statusRef = useRef(status); statusRef.current = status;

  const kick = useCallback((e: any) => { if (e?.status === 401) setErr('Sesi login berakhir atau akunmu dipakai di perangkat lain.'); }, []);

  useEffect(() => {
    api<Data>(`/api/siswa/sesi/${id}`).then((r) => {
      if (r.status === 'selesai') { setHasil({ nilai: r.nilai ?? null }); setStatus('selesai'); return; }
      setD(r); setJaw(r.jawaban || {}); setRagu(r.ragu || []); setSisa(r.sisa); setStatus(r.status); setLanggar(r.pelanggaran);
      if (fsOk() && !isFs()) setPerluFs(true);
    }).catch((e) => { kick(e); setErr((x) => x || e.message); });
  }, [id, kick]);

  // ---------- pelanggaran ----------
  const lapor = useCallback(async (jenis: string, detail = '') => {
    if (statusRef.current !== 'berlangsung' || Date.now() < grace.current) return;
    const now = Date.now();
    if (now - (lastLog.current._any || 0) < 2500 || now - (lastLog.current[jenis] || 0) < 6000) return; // satu kejadian = satu catatan
    lastLog.current[jenis] = now; lastLog.current._any = now;
    try {
      const r = await api(`/api/siswa/sesi/${id}`, { body: { aksi: 'langgar', jenis, detail } });
      setLanggar(r.pelanggaran); setStatus(r.status);
      setToast(`${JENIS_LANGGAR[jenis] || jenis} tercatat (${r.pelanggaran}${r.maks ? `/${r.maks}` : ''})`);
      requestAnimationFrame(() => fxWarn(toastEl.current));
      setTimeout(() => setToast(''), 4500);
    } catch (e) { kick(e); }
  }, [id, kick]);

  useEffect(() => {
    if (!d) return;
    const onVis = () => { if (document.hidden) { setFokus(false); lapor('pindah_tab'); } };
    const onBlur = () => { setFokus(false); setTimeout(() => { if (!document.hidden && !document.hasFocus()) lapor('blur'); }, 800); };
    const onFocus = () => setFokus(true);
    const onFs = () => { if (fsOk() && !isFs() && statusRef.current === 'berlangsung') { setPerluFs(true); lapor('keluar_fullscreen'); } };
    const stop = (jenis: string) => (e: Event) => { e.preventDefault(); lapor(jenis); };
    const onCopy = stop('salin'), onCtx = (e: Event) => { e.preventDefault(); lapor('klik_kanan'); };
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(); const mod = e.ctrlKey || e.metaKey;
      if (k === 'f12' || (mod && e.shiftKey && ['i', 'j', 'c', 'k'].includes(k)) || (mod && e.altKey && ['i', 'j', 'c'].includes(k))) { e.preventDefault(); lapor('devtools', e.key); return; }
      if (k === 'printscreen' || (e.metaKey && e.shiftKey && ['3', '4', '5', 's'].includes(k))) { e.preventDefault(); lapor('cetak', e.key); navigator.clipboard?.writeText('').catch(() => {}); return; }
      if (mod && ['c', 'v', 'x', 'a', 'p', 's', 'u'].includes(k)) { e.preventDefault(); lapor(k === 'p' ? 'cetak' : 'shortcut', `Ctrl+${k.toUpperCase()}`); return; }
      if (e.altKey && k === 'tab') e.preventDefault();
    };
    const onPrint = () => lapor('cetak');
    const onDrag = (e: Event) => e.preventDefault();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur); window.addEventListener('focus', onFocus);
    document.addEventListener('fullscreenchange', onFs);
    ['copy', 'cut', 'paste'].forEach((t) => document.addEventListener(t, onCopy));
    document.addEventListener('contextmenu', onCtx);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('dragstart', onDrag);
    window.addEventListener('beforeprint', onPrint);
    // deteksi DevTools terbuka & layar terbagi
    const iv = setInterval(() => {
      const dw = window.outerWidth - window.innerWidth, dh = window.outerHeight - window.innerHeight;
      if (window.outerWidth > 0 && (dw > 220 || dh > 260) && !/Mobi|Android/i.test(navigator.userAgent)) lapor('devtools', `selisih ${dw}x${dh}`);
      if (isFs() && window.innerWidth < screen.width * 0.75) lapor('layar_terbagi');
    }, 2000);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur); window.removeEventListener('focus', onFocus);
      document.removeEventListener('fullscreenchange', onFs);
      ['copy', 'cut', 'paste'].forEach((t) => document.removeEventListener(t, onCopy));
      document.removeEventListener('contextmenu', onCtx);
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('dragstart', onDrag);
      window.removeEventListener('beforeprint', onPrint);
      clearInterval(iv);
    };
  }, [d, lapor]);

  // ---------- waktu & sinkronisasi ----------
  const selesai = useCallback(async (auto = false) => {
    try {
      const r = await api(`/api/siswa/sesi/${id}`, { body: { aksi: 'selesai' } });
      setStatus('selesai'); setHasil({ nilai: r.nilai ?? null }); setKonfirm(false);
      if (!auto) fxFinish(finishBtn.current);
      document.exitFullscreen?.().catch(() => {});
    } catch (e: any) { kick(e); alert(e.message); }
  }, [id, kick]);

  useEffect(() => {
    if (!d || status === 'selesai') return;
    const t = setInterval(() => setSisa((s) => Math.max(0, s - 1)), 1000);
    const p = setInterval(async () => {
      try {
        const r = await api(`/api/siswa/sesi/${id}`, { body: { aksi: 'ping' } });
        if (r.status === 'selesai') { setStatus('selesai'); setHasil({ nilai: null }); return; }
        setStatus(r.status); setSisa(r.sisa); setLanggar(r.pelanggaran);
      } catch (e) { kick(e); }
    }, statusRef.current === 'terkunci' ? 5000 : 20000);
    return () => { clearInterval(t); clearInterval(p); };
  }, [d, id, status, kick]);

  useEffect(() => { if (d && sisa === 0 && status !== 'selesai') selesai(true); }, [sisa, d, status, selesai]);

  // ---------- jawaban ----------
  const kirim = useCallback(async (soalId: number, v: any) => {
    setSimpan('proses');
    for (let i = 0; i < 3; i++) {
      try { await api(`/api/siswa/sesi/${id}`, { body: { aksi: 'jawab', soal_id: soalId, jawaban: v } }); setSimpan('ok'); return; }
      catch (e: any) { if (e.status === 401) return kick(e); if (e.status === 400) break; await new Promise((r) => setTimeout(r, 800 * (i + 1))); }
    }
    setSimpan('gagal');
  }, [id, kick]);

  function setJawab(s: S, v: any) {
    setJaw((j) => ({ ...j, [s.id]: v }));
    kirim(s.id, v);
  }
  function toggleRagu(el: HTMLElement) {
    const sid = d!.soal[cur].id;
    const r = ragu.includes(sid) ? ragu.filter((x) => x !== sid) : [...ragu, sid];
    setRagu(r); fxSwish(el);
    api(`/api/siswa/sesi/${id}`, { body: { aksi: 'ragu', ragu: r } }).catch(kick);
  }

  async function masukFs(el?: HTMLElement) {
    try { await document.documentElement.requestFullscreen(); } catch {}
    grace.current = Date.now() + 1500; setPerluFs(false); fxClick(el);
  }

  // ---------- tampilan ----------
  if (err) return (
    <div className="min-h-screen grid place-items-center p-6"><div className="clay p-8 max-w-md text-center"><div className="text-5xl mb-3">⚠️</div><p className="font-bold">{err}</p><Link href="/" className="btn btn-pri mt-5">Masuk lagi</Link></div></div>
  );
  if (hasil) return (
    <div className="min-h-screen grid place-items-center p-6">
      <div className="clay p-10 max-w-md w-full text-center fade-in">
        <div className="text-6xl">🎉</div>
        <h1 className="text-2xl font-extrabold mt-3">Ujian selesai!</h1>
        {hasil.nilai != null ? <><div className="text-7xl font-extrabold text-[var(--pri)] mt-4">{Number(hasil.nilai)}</div><p className="text-[var(--muted)] font-bold">Nilai kamu</p></> : <p className="text-[var(--muted)] mt-3">Jawabanmu sudah tersimpan. Nilai akan diumumkan oleh guru.</p>}
        <div className="flex gap-3 justify-center mt-7"><Link href={`/siswa/riwayat/${id}`} className="btn btn-ghost">Lihat hasil</Link><Link href="/siswa" className="btn btn-pri">Kembali</Link></div>
        <Credit className="mt-6" />
      </div>
    </div>
  );
  if (!d) return <div className="min-h-screen grid place-items-center"><div className="clay p-8 font-bold">Menyiapkan ujian…</div></div>;

  const s = d.soal[cur];
  const j = jaw[s.id];
  const dijawab = d.soal.filter((x) => terjawab(x.tipe, jaw[x.id])).length;
  const huruf = (i: number) => String.fromCharCode(65 + i);
  const kritis = sisa <= 300;

  return (
    <div className="exam-lock min-h-screen" style={{ fontSize: `${font}rem` }}>
      <div className="watermark" aria-hidden>{Array.from({ length: 40 }, (_, i) => <span key={i}>{d.siswa.nama} · {d.siswa.email}</span>)}</div>

      <header className="sticky top-0 z-30 p-3 md:p-4">
        <div className="clay !rounded-[22px] px-4 py-3 flex items-center gap-3 flex-wrap">
          <div className="min-w-0 flex-1 basis-full sm:basis-0"><div className="font-extrabold truncate">{d.ujian.nama}</div><div className="text-xs text-[var(--muted)] truncate">{d.siswa.nama} · {d.ujian.jenjang}{d.ujian.mapel ? ` · ${d.ujian.mapel}` : ''}</div></div>
          <span className={`chip ${simpan === 'ok' ? 'chip-mint' : simpan === 'proses' ? 'chip-sun' : 'chip-red'}`}>{simpan === 'ok' ? '✔ Tersimpan' : simpan === 'proses' ? 'Menyimpan…' : '⚠ Gagal simpan'}</span>
          {langgar > 0 && <span className="chip chip-red">🚨 {langgar}{d.maks ? `/${d.maks}` : ''}</span>}
          <div className="flex gap-1"><button className="btn btn-ghost btn-sm !px-2.5" onClick={() => setFont((f) => Math.max(0.85, f - 0.1))}>A-</button><button className="btn btn-ghost btn-sm !px-2.5" onClick={() => setFont((f) => Math.min(1.4, f + 0.1))}>A+</button></div>
          <div className={`clay-inset px-4 py-2 font-mono font-black text-lg ${kritis ? 'text-[var(--red)]' : 'text-[var(--pri-d)]'}`}>⏱ {fmt(sisa)}</div>
          <button className="btn btn-ghost btn-sm lg:hidden" onClick={() => setNav(!nav)}>🔢 {dijawab}/{d.soal.length}</button>
        </div>
      </header>

      <div className={`max-w-6xl mx-auto px-3 md:px-4 pb-10 grid lg:grid-cols-[1fr_290px] gap-5 transition ${!fokus || perluFs || status === 'terkunci' ? 'blurred' : ''}`}>
        <section className="clay p-5 md:p-7 fade-in" key={s.id}>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2"><span className="w-11 h-11 rounded-2xl grid place-items-center text-white font-black bg-gradient-to-br from-[#9479FF] to-[#5B3FE0]">{cur + 1}</span><span className="chip chip-pri">{TIPE_LABEL[s.tipe]}</span></div>
            <span className="text-sm text-[var(--muted)]">dari {d.soal.length} soal</span>
          </div>
          {s.stimulus && <div className="clay-inset p-4 mb-4"><Rich text={s.stimulus} /></div>}
          <Rich text={s.pertanyaan} className="font-medium text-[1.05em]" />
          {s.tipe === 'mcma' && <p className="text-sm text-[var(--muted)] mt-2">Pilih <b>lebih dari satu</b> jawaban yang benar.</p>}

          <div className="mt-5 space-y-3">
            {s.tipe === 'kategori' ? (
              <div className="space-y-3">
                <p className="text-sm text-[var(--muted)]">Tentukan <b>{s.label_kategori[0]}</b> atau <b>{s.label_kategori[1]}</b> untuk setiap pernyataan.</p>
                {s.opsi.map((o, i) => (
                  <div key={o.id} className="clay-sm p-3 md:p-4 flex flex-col md:flex-row md:items-center gap-3">
                    <div className="flex gap-3 flex-1"><span className="font-black text-[var(--muted)]">{i + 1}.</span><Rich text={o.teks} /></div>
                    <div className="flex gap-2">{[true, false].map((v) => (
                      <button key={String(v)} className={`btn btn-sm min-w-[96px] ${j?.[o.id] === v ? (v ? 'btn-mint' : 'btn-pink') : 'btn-ghost'}`}
                        onClick={(e) => { fxPick(e.currentTarget); setJawab(s, { ...(j || {}), [o.id]: v }); }}>{s.label_kategori[v ? 0 : 1]}</button>
                    ))}</div>
                  </div>
                ))}
              </div>
            ) : s.opsi.map((o, i) => {
              const on = s.tipe === 'pg' ? j === o.id : Array.isArray(j) && j.includes(o.id);
              return (
                <button key={o.id} className="opt" data-on={on} role={s.tipe === 'pg' ? 'radio' : 'checkbox'} aria-checked={on}
                  onClick={(e) => {
                    fxPick(e.currentTarget.querySelector('.bul'));
                    if (s.tipe === 'pg') setJawab(s, on ? null : o.id);
                    else { const set = new Set<string>(Array.isArray(j) ? j : []); on ? set.delete(o.id) : set.add(o.id); setJawab(s, [...set]); }
                  }}>
                  <span className={`bul ${s.tipe === 'mcma' ? 'box' : '!rounded-full'}`}>{huruf(i)}</span>
                  <Rich text={o.teks} className="pt-1 flex-1" />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mt-8">
            <button className="btn btn-ghost" disabled={cur === 0} onClick={(e) => { fxClick(e.currentTarget); setCur(cur - 1); }}>← Sebelumnya</button>
            <button className={`btn ${ragu.includes(s.id) ? 'btn-sun' : 'btn-ghost'}`} onClick={(e) => toggleRagu(e.currentTarget)}>🤔 Ragu-ragu</button>
            {cur < d.soal.length - 1
              ? <button className="btn btn-pri" onClick={(e) => { fxClick(e.currentTarget); setCur(cur + 1); }}>Berikutnya →</button>
              : <button className="btn btn-mint" onClick={() => setKonfirm(true)}>✔ Selesai</button>}
          </div>
        </section>

        <aside className={`${nav ? 'block' : 'hidden'} lg:block`}>
          <div className="clay p-5 lg:sticky lg:top-28">
            <div className="flex items-center justify-between mb-3"><b>Nomor soal</b><span className="text-sm text-[var(--muted)]">{dijawab}/{d.soal.length}</span></div>
            <div className="grid grid-cols-5 gap-2.5">
              {d.soal.map((x, i) => (
                <button key={x.id} className="navnum" data-cur={i === cur} data-st={ragu.includes(x.id) ? 'ragu' : terjawab(x.tipe, jaw[x.id]) ? 'done' : ''} onClick={() => { setCur(i); setNav(false); }}>{i + 1}</button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 mt-4 text-xs"><span className="chip chip-mint">Dijawab</span><span className="chip chip-sun">Ragu</span><span className="chip chip-gray">Kosong</span></div>
            <button className="btn btn-mint w-full mt-5" onClick={() => setKonfirm(true)}>✔ Selesai ujian</button>
          </div>
        </aside>
      </div>

      {toast && <div ref={toastEl} className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] w-max max-w-[90vw] text-center clay !bg-[#FFE0E4] px-5 py-3 font-bold text-[#B5182F] fade-in">🚨 {toast}</div>}

      {perluFs && status === 'berlangsung' && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-[#2B2D42]/30">
          <div className="clay p-8 max-w-md text-center fade-in">
            <div className="text-5xl">🖥️</div>
            <h2 className="text-xl font-extrabold mt-3">Mode layar penuh diperlukan</h2>
            <p className="text-sm text-[var(--muted)] mt-2">Ujian hanya dapat dikerjakan dalam layar penuh. Keluar dari layar penuh dicatat sebagai pelanggaran.</p>
            <button className="btn btn-pri mt-6" onClick={(e) => masukFs(e.currentTarget)}>Masuk layar penuh & lanjutkan</button>
          </div>
        </div>
      )}

      {status === 'terkunci' && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-[#2B2D42]/40">
          <div className="clay p-8 max-w-md text-center fade-in">
            <div className="text-6xl">🔒</div>
            <h2 className="text-xl font-extrabold mt-3">Ujian terkunci</h2>
            <p className="text-sm text-[var(--muted)] mt-2">Terlalu banyak pelanggaran ({langgar}). Hubungi pengawas untuk membuka kunci. Halaman ini akan lanjut otomatis setelah dibuka.</p>
            <p className="font-mono font-black text-2xl mt-4 text-[var(--red)]">⏱ {fmt(sisa)}</p>
          </div>
        </div>
      )}

      {konfirm && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-[#2B2D42]/30" onClick={() => setKonfirm(false)}>
          <div className="clay p-8 max-w-md w-full text-center fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="text-5xl">🏁</div>
            <h2 className="text-xl font-extrabold mt-3">Selesaikan ujian?</h2>
            <div className="grid grid-cols-3 gap-3 mt-5 text-sm">
              <div className="clay-sm p-3"><div className="text-2xl font-extrabold text-[var(--mint)]">{dijawab}</div>dijawab</div>
              <div className="clay-sm p-3"><div className="text-2xl font-extrabold text-[#C98A00]">{ragu.length}</div>ragu</div>
              <div className="clay-sm p-3"><div className="text-2xl font-extrabold text-[var(--red)]">{d.soal.length - dijawab}</div>kosong</div>
            </div>
            <p className="text-sm text-[var(--muted)] mt-4">Setelah selesai, jawaban tidak dapat diubah lagi.</p>
            <div className="flex gap-3 mt-6"><button className="btn btn-ghost flex-1" onClick={() => setKonfirm(false)}>Periksa lagi</button><button ref={finishBtn} className="btn btn-mint flex-1" onClick={() => selesai()}>Ya, selesai</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';
import { fxClick, fxPop } from '@/lib/fx';

export default function LoginCard() {
  const [tab, setTab] = useState<'siswa' | 'admin'>('siswa');
  const [f, setF] = useState({ email: '', nama: '', username: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      if (tab === 'siswa') await api('/api/auth/siswa', { body: { email: f.email, nama: f.nama } });
      else await api('/api/auth/admin', { body: { username: f.username, password: f.password } });
      fxPop(btn.current);
      setTimeout(() => router.replace(tab === 'siswa' ? '/siswa' : '/admin'), 350);
    } catch (x: any) { setErr(x.message); setBusy(false); }
  }

  return (
    <section className="clay p-7 md:p-9 w-full max-w-md mx-auto fade-in">
      <div className="clay-inset p-1.5 flex mb-7">
        {(['siswa', 'admin'] as const).map((t) => (
          <button key={t} type="button" onClick={(e) => { setTab(t); setErr(''); fxClick(e.currentTarget); }}
            className={`flex-1 py-2.5 rounded-[14px] font-bold capitalize transition ${tab === t ? 'bg-[var(--card)] shadow-[4px_4px_10px_rgba(124,132,190,.25)] text-[var(--pri-d)]' : 'text-[var(--muted)]'}`}>
            {t === 'siswa' ? '🎒 Siswa' : '🧑‍🏫 Admin'}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4">
        {tab === 'siswa' ? (
          <>
            <div><label className="label">Email</label><input className="input" type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="nama@email.com" /></div>
            <div><label className="label">Nama lengkap</label><input className="input" required value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} placeholder="Sesuai kartu peserta" /></div>
            <p className="text-xs text-[var(--muted)]">Tidak perlu daftar. Masuk berikutnya gunakan email dan nama lengkap yang sama.</p>
          </>
        ) : (
          <>
            <div><label className="label">Username</label><input className="input" required value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} autoComplete="username" /></div>
            <div><label className="label">Password</label><input className="input" type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" /></div>
          </>
        )}
        {err && <div className="chip chip-red !rounded-2xl !py-2 !px-3 w-full">{err}</div>}
        <button ref={btn} className="btn btn-pri w-full !py-3.5 text-lg" disabled={busy}>{busy ? 'Memproses…' : 'Masuk'}</button>
      </form>
    </section>
  );
}

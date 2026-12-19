'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/client';

export default function SiswaNav({ nama, email }: { nama: string; email: string }) {
  const path = usePathname(); const router = useRouter();
  const tab = (h: string, l: string) => (
    <Link href={h} className={`px-4 py-2 rounded-2xl font-bold text-sm ${path === h ? 'bg-[#EFEAFF] text-[var(--pri-d)] shadow-[var(--clay-press)]' : ''}`}>{l}</Link>
  );
  return (
    <header className="clay p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl grid place-items-center text-xl bg-gradient-to-br from-[#FF9CC8] to-[#F2559C] shadow-[4px_6px_12px_rgba(242,85,156,.3)]">🎒</div>
        <div><div className="font-extrabold leading-tight">{nama}</div><div className="text-xs text-[var(--muted)]">{email}</div></div>
      </div>
      <nav className="flex items-center gap-1">
        {tab('/siswa', '📝 Ujian')}{tab('/siswa/riwayat', '📜 Riwayat')}
        <button className="btn btn-ghost btn-sm ml-2" onClick={async () => { await api('/api/auth/logout', { body: {} }); router.replace('/'); }}>Keluar</button>
      </nav>
    </header>
  );
}

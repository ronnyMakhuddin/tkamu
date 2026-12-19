'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client';
import Credit from './Credit';

const MENU = [
  ['/admin', '🏠', 'Dasbor'],
  ['/admin/soal', '📚', 'Bank Soal'],
  ['/admin/impor', '📥', 'Impor Soal'],
  ['/admin/mapel', '🏷️', 'Mata Pelajaran'],
  ['/admin/ujian', '📝', 'Ujian & Monitor'],
  ['/admin/siswa', '🎒', 'Siswa & Riwayat'],
  ['/admin/pengaturan', '⚙️', 'Pengaturan'],
];

export default function AdminNav({ nama }: { nama: string }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const active = (h: string) => (h === '/admin' ? path === h : path.startsWith(h));
  return (
    <aside className="lg:w-64 lg:flex-none mb-4 lg:mb-0">
      <div className="clay p-4 lg:p-5 lg:sticky lg:top-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl grid place-items-center text-white font-black bg-gradient-to-br from-[#9479FF] to-[#5B3FE0] shadow-[4px_6px_12px_rgba(91,63,224,.35)]">TKA</div>
            <div><div className="font-extrabold leading-tight">CBT TKA</div><div className="text-xs text-[var(--muted)]">{nama}</div></div>
          </div>
          <button className="lg:hidden btn btn-ghost btn-sm" onClick={() => setOpen(!open)}>☰</button>
        </div>
        <nav className={`${open ? 'grid' : 'hidden'} lg:grid gap-1.5 mt-5`}>
          {MENU.map(([h, i, l]) => (
            <Link key={h} href={h} onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl font-semibold transition ${active(h) ? 'bg-[#EFEAFF] text-[var(--pri-d)] shadow-[var(--clay-press)]' : 'hover:bg-white/60'}`}>
              <span>{i}</span>{l}
            </Link>
          ))}
          <button className="btn btn-ghost btn-sm mt-3" onClick={async () => { await api('/api/auth/logout', { body: {} }); router.replace('/'); }}>Keluar</button>
          <Credit className="text-center mt-3" />
        </nav>
      </div>
    </aside>
  );
}

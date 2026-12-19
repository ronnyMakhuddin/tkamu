import { redirect } from 'next/navigation';
import { getAdmin, getSiswa } from '@/lib/auth';
import LoginCard from './LoginCard';
import Credit from '@/components/Credit';

export const dynamic = 'force-dynamic';

export default async function Home() {
  if (await getAdmin()) redirect('/admin');
  if (await getSiswa().catch(() => null)) redirect('/siswa');
  return (
    <main className="min-h-screen grid lg:grid-cols-2 gap-10 items-center px-5 py-10 max-w-6xl mx-auto">
      <section className="relative fade-in">
        <div className="blob w-24 h-24 -top-6 -left-4 bg-[#E7E0FF] hidden md:block" />
        <div className="blob w-14 h-14 top-40 right-10 bg-[#FFE1EE] hidden md:block" />
        <div className="relative">
          <span className="chip chip-pri mb-4">Tes Kemampuan Akademik</span>
          <h1 className="text-4xl md:text-6xl font-extrabold leading-[1.05] tracking-tight">
            CBT <span className="text-[var(--pri)]">TKA</span><br />SD · SMP · SMA
          </h1>
          <p className="mt-5 text-lg text-[var(--muted)] max-w-md">
            Ujian berbasis komputer dengan soal pilihan ganda, PG kompleks, dan kategori. Aman, adil, dan menyenangkan.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4 max-w-md">
            {[['🎯', 'PG & MCMA'], ['✅', 'Benar/Salah'], ['🛡️', 'Anti Curang']].map(([i, t]) => (
              <div key={t} className="clay-sm p-4 text-center">
                <div className="text-2xl">{i}</div>
                <div className="text-xs font-bold mt-1">{t}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <LoginCard />
      <Credit className="lg:col-span-2 text-center -mt-4" />
    </main>
  );
}

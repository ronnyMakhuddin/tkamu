import { redirect } from 'next/navigation';
import { getSiswa } from '@/lib/auth';
import SiswaNav from '@/components/SiswaNav';

export const dynamic = 'force-dynamic';

export default async function SiswaLayout({ children }: { children: React.ReactNode }) {
  const s = await getSiswa();
  if (!s) redirect('/');
  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6">
      <SiswaNav nama={s.nama} email={s.email} />
      <main className="fade-in">{children}</main>
    </div>
  );
}

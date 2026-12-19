import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/auth';
import AdminNav from '@/components/AdminNav';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const a = await getAdmin();
  if (!a) redirect('/');
  return (
    <div className="min-h-screen lg:flex gap-6 p-4 lg:p-6">
      <AdminNav nama={a.nama} />
      <main className="flex-1 min-w-0 fade-in">{children}</main>
    </div>
  );
}

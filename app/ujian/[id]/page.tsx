import { redirect } from 'next/navigation';
import { getSiswa } from '@/lib/auth';
import ExamRoom from './ExamRoom';

export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getSiswa())) redirect('/');
  return <ExamRoom id={Number((await params).id)} />;
}

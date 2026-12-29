import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/auth';
import Pratinjau from './Pratinjau';

export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdmin())) redirect('/');
  return <Pratinjau id={(await params).id} />;
}

import PageHead from '@/components/PageHead';
import SoalForm from '@/components/SoalForm';
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <><PageHead title={`Sunting soal #${id}`} /><SoalForm id={Number(id)} /></>;
}

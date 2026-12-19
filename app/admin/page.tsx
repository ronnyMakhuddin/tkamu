import Link from 'next/link';
import { q } from '@/lib/db';
import PageHead from '@/components/PageHead';

export default async function Dasbor() {
  const [c] = await q<any>(`select
    (select count(*)::int from cbt_tka.soal) soal,
    (select count(*)::int from cbt_tka.ujian) ujian,
    (select count(*)::int from cbt_tka.ujian where aktif) ujian_aktif,
    (select count(*)::int from cbt_tka.siswa) siswa,
    (select count(*)::int from cbt_tka.sesi where status='berlangsung') berlangsung,
    (select count(*)::int from cbt_tka.sesi where status='terkunci') terkunci,
    (select count(*)::int from cbt_tka.log_pelanggaran where at > now() - interval '24 hours') langgar24`);
  const perJenjang = await q<any>(`select jenjang, tipe, count(*)::int n from cbt_tka.soal group by 1,2`);
  const terbaru = await q<any>(`select s.id, s.status, s.nilai, s.selesai_at, w.nama, u.nama ujian from cbt_tka.sesi s join cbt_tka.siswa w on w.id=s.siswa_id join cbt_tka.ujian u on u.id=s.ujian_id order by coalesce(s.selesai_at, s.mulai_at) desc limit 8`);
  const cards = [
    ['📚', 'Soal', c.soal, 'chip-pri'], ['📝', 'Ujian aktif', `${c.ujian_aktif}/${c.ujian}`, 'chip-mint'], ['🎒', 'Siswa', c.siswa, 'chip-sun'],
    ['⏱️', 'Sedang ujian', c.berlangsung, 'chip-pri'], ['🔒', 'Terkunci', c.terkunci, 'chip-red'], ['🚨', 'Pelanggaran 24 jam', c.langgar24, 'chip-pink'],
  ];
  return (
    <>
      <PageHead title="Dasbor" sub="Ringkasan CBT TKA">
        <Link href="/admin/soal/baru" className="btn btn-pri">+ Soal baru</Link>
        <Link href="/admin/impor" className="btn btn-ghost">📥 Impor soal</Link>
      </PageHead>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {cards.map(([i, l, v, ch]) => (
          <div key={l} className="clay p-5">
            <div className={`chip ${ch}`}>{i} {l}</div>
            <div className="text-4xl font-extrabold mt-3">{v}</div>
          </div>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <div className="clay p-6">
          <h3 className="font-extrabold mb-4">Bank soal per jenjang</h3>
          <table className="w-full text-sm">
            <thead><tr className="text-[var(--muted)] text-xs uppercase"><th className="text-left p-2">Jenjang</th><th>PG</th><th>MCMA</th><th>Kategori</th></tr></thead>
            <tbody>{['SD', 'SMP', 'SMA'].map((j) => (
              <tr key={j} className="border-t border-[var(--line)]"><td className="p-2 font-bold">{j}</td>
                {['pg', 'mcma', 'kategori'].map((t) => <td key={t} className="text-center">{perJenjang.find((x) => x.jenjang === j && x.tipe === t)?.n ?? 0}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>
        <div className="clay p-6">
          <h3 className="font-extrabold mb-4">Aktivitas terbaru</h3>
          {!terbaru.length && <p className="text-[var(--muted)] text-sm">Belum ada siswa yang mengerjakan.</p>}
          <div className="space-y-2">{terbaru.map((t) => (
            <Link href={`/admin/sesi/${t.id}`} key={t.id} className="flex items-center justify-between clay-sm px-4 py-2.5 text-sm">
              <div><b>{t.nama}</b><div className="text-xs text-[var(--muted)]">{t.ujian}</div></div>
              {t.status === 'selesai' ? <span className="chip chip-mint">{Number(t.nilai)}</span> : <span className={`chip ${t.status === 'terkunci' ? 'chip-red' : 'chip-sun'}`}>{t.status}</span>}
            </Link>
          ))}</div>
        </div>
      </div>
    </>
  );
}

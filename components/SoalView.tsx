import Rich from './Rich';
import type { Opsi, Tipe } from '@/lib/types';

/** Tampilan soal hanya-baca, dengan kunci/jawaban opsional (untuk pratinjau & riwayat). */
export default function SoalView({ s, jawaban, kunci }: {
  s: { tipe: Tipe; stimulus: string; pertanyaan: string; opsi: Opsi[]; label_kategori: [string, string] };
  jawaban?: any; kunci?: any;
}) {
  const showK = kunci !== undefined && kunci !== null;
  return (
    <div className="space-y-3">
      {s.stimulus && <div className="clay-inset p-4 text-[.95rem]"><Rich text={s.stimulus} /></div>}
      <Rich text={s.pertanyaan} className="font-medium" />
      {s.tipe === 'kategori' ? (
        <table className="w-full text-sm">
          <thead><tr className="text-[var(--muted)] text-xs uppercase"><th className="text-left p-2">Pernyataan</th><th className="p-2">{s.label_kategori[0]}</th><th className="p-2">{s.label_kategori[1]}</th></tr></thead>
          <tbody>{s.opsi.map((o) => {
            const j = jawaban?.[o.id]; const k = kunci?.[o.id];
            return (
              <tr key={o.id} className="border-t border-[var(--line)]">
                <td className="p-2"><Rich text={o.teks} /></td>
                {[true, false].map((v) => (
                  <td key={String(v)} className="p-2 text-center">
                    <span className={`inline-grid place-items-center w-7 h-7 rounded-full text-xs font-bold ${j === v ? (showK ? (k === v ? 'bg-[var(--mint)] text-white' : 'bg-[var(--red)] text-white') : 'bg-[var(--pri)] text-white') : showK && k === v ? 'ring-2 ring-[var(--mint)]' : 'bg-[var(--bg2)]'}`}>{j === v ? '●' : ''}</span>
                  </td>
                ))}
              </tr>
            );
          })}</tbody>
        </table>
      ) : (
        <div className="space-y-2">
          {s.opsi.map((o) => {
            const dipilih = s.tipe === 'pg' ? jawaban === o.id : Array.isArray(jawaban) && jawaban.includes(o.id);
            const benar = showK && (s.tipe === 'pg' ? kunci === o.id : (kunci as string[]).includes(o.id));
            return (
              <div key={o.id} className={`flex gap-3 items-start p-2.5 rounded-2xl ${benar ? 'bg-[#D5F6EA]' : dipilih && showK ? 'bg-[#FFE0E4]' : dipilih ? 'bg-[#EFEAFF]' : ''}`}>
                <span className={`flex-none w-8 h-8 grid place-items-center font-bold ${s.tipe === 'mcma' ? 'rounded-lg' : 'rounded-full'} ${dipilih ? 'bg-[var(--pri)] text-white' : 'bg-[var(--bg2)]'}`}>{o.id}</span>
                <Rich text={o.teks} className="pt-1 flex-1" />
                {benar && <span className="chip chip-mint">Kunci</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

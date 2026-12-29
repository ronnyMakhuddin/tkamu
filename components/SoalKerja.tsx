'use client';
import Rich from './Rich';
import { fxPick } from '@/lib/fx';
import { TIPE_LABEL, type Opsi, type Tipe } from '@/lib/types';

export type SoalSiswa = { id: number; tipe: Tipe; stimulus: string; pertanyaan: string; opsi: Opsi[]; label_kategori: [string, string] };

/** Satu soal yang bisa dijawab. Dipakai ruang ujian siswa dan pratinjau admin agar tampilannya selalu sama. */
export default function SoalKerja({ s, nomor, total, jawaban: j, onJawab }: {
  s: SoalSiswa; nomor: number; total: number; jawaban: any; onJawab: (v: any) => void;
}) {
  const huruf = (i: number) => String.fromCharCode(65 + i);
  return (
    <>
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2"><span className="w-11 h-11 rounded-2xl grid place-items-center text-white font-black bg-gradient-to-br from-[#9479FF] to-[#5B3FE0]">{nomor}</span><span className="chip chip-pri">{TIPE_LABEL[s.tipe]}</span></div>
        <span className="text-sm text-[var(--muted)]">dari {total} soal</span>
      </div>
      {s.stimulus && <div className="clay-inset p-4 mb-4"><Rich text={s.stimulus} /></div>}
      <Rich text={s.pertanyaan} className="font-medium text-[1.05em]" />
      {s.tipe === 'mcma' && <p className="text-sm text-[var(--muted)] mt-2">Pilih <b>lebih dari satu</b> jawaban yang benar.</p>}

      <div className="mt-5 space-y-3">
        {s.tipe === 'kategori' ? (
          <div className="space-y-3">
            <p className="text-sm text-[var(--muted)]">Tentukan <b>{s.label_kategori[0]}</b> atau <b>{s.label_kategori[1]}</b> untuk setiap pernyataan.</p>
            {s.opsi.map((o, i) => (
              <div key={o.id} className="clay-sm p-3 md:p-4 flex flex-col md:flex-row md:items-center gap-3">
                <div className="flex gap-3 flex-1"><span className="font-black text-[var(--muted)]">{i + 1}.</span><Rich text={o.teks} /></div>
                <div className="flex gap-2">{[true, false].map((v) => (
                  <button key={String(v)} className={`btn btn-sm min-w-[96px] ${j?.[o.id] === v ? (v ? 'btn-mint' : 'btn-pink') : 'btn-ghost'}`}
                    onClick={(e) => { fxPick(e.currentTarget); onJawab({ ...(j || {}), [o.id]: v }); }}>{s.label_kategori[v ? 0 : 1]}</button>
                ))}</div>
              </div>
            ))}
          </div>
        ) : s.opsi.map((o, i) => {
          const on = s.tipe === 'pg' ? j === o.id : Array.isArray(j) && j.includes(o.id);
          return (
            <button key={o.id} className="opt" data-on={on} role={s.tipe === 'pg' ? 'radio' : 'checkbox'} aria-checked={on}
              onClick={(e) => {
                fxPick(e.currentTarget.querySelector('.bul'));
                if (s.tipe === 'pg') onJawab(on ? null : o.id);
                else { const set = new Set<string>(Array.isArray(j) ? j : []); on ? set.delete(o.id) : set.add(o.id); onJawab([...set]); }
              }}>
              <span className={`bul ${s.tipe === 'mcma' ? 'box' : '!rounded-full'}`}>{huruf(i)}</span>
              <Rich text={o.teks} className="pt-1 flex-1" />
            </button>
          );
        })}
      </div>
    </>
  );
}

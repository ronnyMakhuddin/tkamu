'use client';
import { Fragment, useRef, useState } from 'react';
import Link from 'next/link';
import PageHead from '@/components/PageHead';
import SoalView from '@/components/SoalView';
import { api } from '@/lib/client';
import { fxFinish } from '@/lib/fx';
import { barisKeSoal, cekSoal, CONTOH, KOLOM } from '@/lib/importer';
import { TIPE_LABEL } from '@/lib/types';

export default function Impor() {
  const [rows, setRows] = useState<any[]>([]);
  const [hasil, setHasil] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [lihat, setLihat] = useState<number | null>(null);
  const [nama, setNama] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  async function template() {
    const X = await import('xlsx');
    const ws = X.utils.json_to_sheet(CONTOH, { header: KOLOM });
    ws['!cols'] = KOLOM.map((k) => ({ wch: ['pertanyaan', 'stimulus', 'pembahasan'].includes(k) ? 50 : 16 }));
    const petunjuk = X.utils.aoa_to_sheet([
      ['PETUNJUK IMPOR SOAL CBT TKA'], [],
      ['jenjang', 'SD / SMP / SMA'],
      ['mapel', 'Nama mata pelajaran (dibuat otomatis bila belum ada)'],
      ['tipe', 'pg = pilihan ganda sederhana · mcma = PG kompleks (lebih dari satu jawaban) · kategori = PG kompleks kategori'],
      ['stimulus', 'Teks bacaan (opsional)'],
      ['pertanyaan', 'Teks soal. Rumus LaTeX di antara $...$ misal $\\frac{1}{2}$ atau $x^2$. Tebal: **teks**'],
      ['gambar', 'URL gambar https://... (opsional). Bisa juga ditulis langsung di teks: ![gambar](https://...)'],
      ['opsi_a..opsi_e', 'Pilihan jawaban. Untuk tipe kategori, isi dengan PERNYATAAN (boleh sampai opsi_h)'],
      ['kunci', 'pg: A · mcma: A,C,E · kategori: satu nilai per pernyataan, mis. B,S,B (Benar/Salah) atau S,TS,S (Sesuai/Tidak Sesuai)'],
      ['label', 'Khusus kategori: Benar/Salah atau Sesuai/Tidak Sesuai'],
      ['bobot', 'Bobot nilai soal (default 1)'],
      ['pembahasan', 'Opsional. Bisa dibuat otomatis dengan AI setelah impor'],
    ]);
    petunjuk['!cols'] = [{ wch: 16 }, { wch: 110 }];
    const wb = X.utils.book_new();
    X.utils.book_append_sheet(wb, ws, 'Soal');
    X.utils.book_append_sheet(wb, petunjuk, 'Petunjuk');
    X.writeFile(wb, 'template-soal-cbt-tka.xlsx');
  }

  async function baca(f?: File) {
    if (!f) return; setHasil(null); setNama(f.name);
    if (f.name.endsWith('.json')) {
      const j = JSON.parse(await f.text());
      setRows((Array.isArray(j) ? j : j.soal || []).map((r: any, i: number) => (r.opsi && typeof r.opsi[0] === 'object' ? { _baris: i + 1, ...r } : barisKeSoal(r, i))));
      return;
    }
    const X = await import('xlsx');
    const wb = X.read(await f.arrayBuffer());
    const ws = wb.Sheets[wb.SheetNames.find((n) => /soal/i.test(n)) || wb.SheetNames[0]];
    const data = X.utils.sheet_to_json<Record<string, any>>(ws, { defval: '', raw: false });
    const norm = data.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k.trim().toLowerCase().replace(/\s+/g, '_'), v])));
    setRows(norm.filter((r) => String(r.pertanyaan || '').trim()).map(barisKeSoal));
    if (fileRef.current) fileRef.current.value = '';
  }

  const valid = rows.filter((r) => !cekSoal(r));

  async function kirim() {
    setBusy(true);
    try {
      let berhasil = 0; const gagal: any[] = [];
      for (let i = 0; i < valid.length; i += 100) {
        const r = await api('/api/admin/soal/import', { body: { rows: valid.slice(i, i + 100) } });
        berhasil += r.berhasil; gagal.push(...r.gagal);
      }
      setHasil({ berhasil, gagal }); fxFinish(btn.current); setRows([]);
    } catch (e: any) { alert(e.message); } finally { setBusy(false); }
  }

  return (
    <>
      <PageHead title="Impor Soal" sub="Unggah Excel (.xlsx), CSV, atau JSON">
        <button className="btn btn-sun" onClick={template}>⬇️ Unduh template Excel</button>
      </PageHead>
      <div className="clay p-8 text-center border-4 border-dashed border-[var(--line)]"
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); baca(e.dataTransfer.files[0]); }}>
        <div className="text-5xl mb-3">📄</div>
        <p className="font-bold">Tarik & lepas file di sini</p>
        <p className="text-sm text-[var(--muted)] mb-4">Format kolom mengikuti template. Tipe: pg, mcma, kategori.</p>
        <button className="btn btn-pri" onClick={() => fileRef.current?.click()}>Pilih file</button>
        <input ref={fileRef} type="file" hidden accept=".xlsx,.xls,.csv,.json" onChange={(e) => baca(e.target.files?.[0])} />
        {nama && <p className="text-xs mt-3 text-[var(--muted)]">{nama}</p>}
      </div>

      {hasil && (
        <div className="clay p-6 mt-6">
          <h3 className="font-extrabold text-lg">✅ {hasil.berhasil} soal berhasil diimpor</h3>
          {hasil.gagal.length > 0 && <ul className="mt-2 text-sm text-[var(--red)]">{hasil.gagal.map((g: any) => <li key={g.baris}>Baris {g.baris}: {g.pesan}</li>)}</ul>}
          <Link href="/admin/soal" className="btn btn-ghost btn-sm mt-4">Lihat bank soal →</Link>
        </div>
      )}

      {rows.length > 0 && (
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <p className="font-bold">{rows.length} baris terbaca · <span className="text-[var(--mint)]">{valid.length} valid</span> · <span className="text-[var(--red)]">{rows.length - valid.length} bermasalah</span></p>
            <button ref={btn} className="btn btn-mint" disabled={busy || !valid.length} onClick={kirim}>{busy ? 'Mengimpor…' : `Impor ${valid.length} soal`}</button>
          </div>
          <div className="overflow-x-auto">
            <table className="table text-sm">
              <thead><tr><th>Baris</th><th>Jenjang</th><th>Mapel</th><th>Tipe</th><th>Pertanyaan</th><th>Status</th></tr></thead>
              <tbody>{rows.map((r, i) => {
                const err = cekSoal(r);
                return (<Fragment key={i}>
                  <tr className="cursor-pointer" onClick={() => setLihat(lihat === i ? null : i)}>
                    <td>{r._baris}</td><td>{r.jenjang}</td><td>{r.mapel}</td><td>{TIPE_LABEL[r.tipe as keyof typeof TIPE_LABEL] || r.tipe}</td>
                    <td className="max-w-md truncate">{r.pertanyaan}</td>
                    <td>{err ? <span className="chip chip-red">{err}</span> : <span className="chip chip-mint">OK</span>}</td>
                  </tr>
                  {lihat === i && <tr><td colSpan={6}><SoalView s={r} kunci={r.kunci} /></td></tr>}
                </Fragment>);
              })}</tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}

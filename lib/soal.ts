import { bad } from './api';
import { JENJANG, type Soal, type Tipe } from './types';

/** Validasi & normalisasi data soal dari editor/impor. */
export function cleanSoal(b: any): Omit<Soal, 'id'> {
  const tipe = b.tipe as Tipe;
  if (!['pg', 'mcma', 'kategori'].includes(tipe)) throw bad('Tipe soal tidak dikenal');
  if (!JENJANG.includes(b.jenjang)) throw bad('Jenjang harus SD, SMP, atau SMA');
  const pertanyaan = String(b.pertanyaan || '').trim();
  if (!pertanyaan) throw bad('Pertanyaan wajib diisi');
  const opsi = (Array.isArray(b.opsi) ? b.opsi : []).map((o: any, i: number) => ({ id: String(o.id || (tipe === 'kategori' ? `P${i + 1}` : String.fromCharCode(65 + i))), teks: String(o.teks ?? '').trim() })).filter((o: any) => o.teks);
  if (opsi.length < 2) throw bad(tipe === 'kategori' ? 'Minimal 2 pernyataan' : 'Minimal 2 pilihan jawaban');
  const ids = new Set(opsi.map((o: any) => o.id));
  let kunci: any = b.kunci;
  if (tipe === 'pg') { if (!ids.has(kunci)) throw bad('Kunci jawaban belum dipilih'); }
  else if (tipe === 'mcma') {
    kunci = (Array.isArray(kunci) ? kunci : []).filter((k: string) => ids.has(k));
    if (kunci.length < 1) throw bad('Pilih minimal satu kunci jawaban (MCMA)');
  } else {
    const k: Record<string, boolean> = {};
    for (const o of opsi) { if (typeof kunci?.[o.id] !== 'boolean') throw bad('Setiap pernyataan harus punya kunci'); k[o.id] = kunci[o.id]; }
    kunci = k;
  }
  const lab = Array.isArray(b.label_kategori) && b.label_kategori.length === 2 ? b.label_kategori.map(String) : ['Benar', 'Salah'];
  return {
    mapel_id: b.mapel_id ? Number(b.mapel_id) : null, jenjang: b.jenjang, tipe,
    stimulus: String(b.stimulus || ''), pertanyaan, opsi, kunci, label_kategori: lab as [string, string],
    bobot: Number(b.bobot) > 0 ? Number(b.bobot) : 1, pembahasan: String(b.pembahasan || ''),
  };
}

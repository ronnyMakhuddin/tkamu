export type Jenjang = 'SD' | 'SMP' | 'SMA';
export const JENJANG: Jenjang[] = ['SD', 'SMP', 'SMA'];
export type Tipe = 'pg' | 'mcma' | 'kategori';
export const TIPE_LABEL: Record<Tipe, string> = {
  pg: 'Pilihan Ganda',
  mcma: 'PG Kompleks (MCMA)',
  kategori: 'PG Kompleks Kategori',
};
export type Opsi = { id: string; teks: string };
/** pg: "A"; mcma: ["A","C"]; kategori: { [id]: true(label pertama) | false(label kedua) } */
export type Kunci = string | string[] | Record<string, boolean>;
export type Soal = {
  id: number; mapel_id: number | null; mapel?: string; jenjang: Jenjang; tipe: Tipe;
  stimulus: string; pertanyaan: string; opsi: Opsi[]; kunci: Kunci; label_kategori: [string, string];
  bobot: number; pembahasan: string;
};
export type Jawaban = string | string[] | Record<string, boolean>;

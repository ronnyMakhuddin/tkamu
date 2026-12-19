'use client';
// Mengubah baris Excel/CSV menjadi data soal.
export const KOLOM = ['jenjang', 'mapel', 'tipe', 'stimulus', 'pertanyaan', 'gambar', 'opsi_a', 'opsi_b', 'opsi_c', 'opsi_d', 'opsi_e', 'kunci', 'label', 'bobot', 'pembahasan'];

export const CONTOH = [
  { jenjang: 'SD', mapel: 'Matematika', tipe: 'pg', stimulus: '', pertanyaan: 'Hasil dari $\\frac{1}{2} + \\frac{1}{4}$ adalah …', gambar: '', opsi_a: '$\\frac{3}{4}$', opsi_b: '$\\frac{2}{6}$', opsi_c: '$\\frac{1}{6}$', opsi_d: '$1$', opsi_e: '', kunci: 'A', label: '', bobot: 1, pembahasan: 'Samakan penyebut: $\\frac{2}{4}+\\frac{1}{4}=\\frac{3}{4}$' },
  { jenjang: 'SMP', mapel: 'Matematika', tipe: 'mcma', stimulus: '', pertanyaan: 'Manakah yang merupakan bilangan prima? (pilih semua yang benar)', gambar: '', opsi_a: '2', opsi_b: '9', opsi_c: '11', opsi_d: '15', opsi_e: '17', kunci: 'A,C,E', label: '', bobot: 2, pembahasan: '' },
  { jenjang: 'SMA', mapel: 'Bahasa Indonesia', tipe: 'kategori', stimulus: 'Bacalah teks berikut. Hutan mangrove melindungi pantai dari abrasi dan menjadi tempat berkembang biak ikan.', pertanyaan: 'Tentukan Benar atau Salah setiap pernyataan berikut!', gambar: '', opsi_a: 'Mangrove mencegah abrasi', opsi_b: 'Mangrove hanya tumbuh di gunung', opsi_c: 'Mangrove menjadi habitat ikan', opsi_d: '', opsi_e: '', kunci: 'B,S,B', label: 'Benar/Salah', bobot: 2, pembahasan: '' },
  { jenjang: 'SMP', mapel: 'Bahasa Indonesia', tipe: 'kategori', stimulus: '', pertanyaan: 'Tentukan apakah pernyataan sesuai atau tidak sesuai dengan isi teks!', gambar: '', opsi_a: 'Pernyataan pertama', opsi_b: 'Pernyataan kedua', opsi_c: '', opsi_d: '', opsi_e: '', kunci: 'S,TS', label: 'Sesuai/Tidak Sesuai', bobot: 1, pembahasan: '' },
];

const up = (v: any) => String(v ?? '').trim().toUpperCase();

function tipeDari(v: string) {
  const t = v.toLowerCase().replace(/[^a-z]/g, '');
  if (['pg', 'pilihanganda', 'pgs', 'pgsederhana', 'single'].includes(t)) return 'pg';
  if (t.includes('mcma') || t.includes('kompleks') && !t.includes('kategori') || t === 'pgk' || t === 'multiple') return 'mcma';
  if (t.includes('kategori') || t.includes('benarsalah') || t.includes('sesuai') || t === 'bs') return 'kategori';
  return t || 'pg';
}

function labelDari(v: string, kunci: string): [string, string] {
  const s = v.trim();
  if (s.includes('/')) { const [a, b] = s.split('/').map((x) => x.trim()); if (a && b) return [a, b]; }
  if (/sesuai/i.test(s) || /\bTS\b/.test(up(kunci))) return ['Sesuai', 'Tidak Sesuai'];
  return ['Benar', 'Salah'];
}

const inisial = (s: string) => s.split(/\s+/).map((w) => w[0]).join('').toUpperCase();

export function barisKeSoal(r: Record<string, any>, i: number) {
  const g = (k: string) => String(r[k] ?? r[k.toUpperCase()] ?? '').trim();
  const tipe = tipeDari(g('tipe'));
  let pertanyaan = g('pertanyaan');
  if (g('gambar')) pertanyaan += `\n![gambar](${g('gambar')})`;
  const teks = 'abcdefgh'.split('').map((h) => g(`opsi_${h}`)).filter((x) => x !== '');
  const kunciRaw = g('kunci');
  const label = labelDari(g('label'), kunciRaw);
  const opsi = teks.map((t, j) => ({ id: tipe === 'kategori' ? `P${j + 1}` : String.fromCharCode(65 + j), teks: t }));
  let kunci: any;
  if (tipe === 'pg') kunci = up(kunciRaw).replace(/[^A-H]/g, '').slice(0, 1);
  else if (tipe === 'mcma') kunci = [...new Set(up(kunciRaw).replace(/[^A-H]/g, '').split(''))].sort();
  else {
    const tok = up(kunciRaw).split(/[,;|]+/).map((x) => x.trim()).filter(Boolean);
    const T = new Set([up(label[0]), inisial(label[0]), '1', 'Y', 'YA', 'TRUE', 'BENAR']);
    const F = new Set([up(label[1]), inisial(label[1]), '0', 'N', 'T', 'TIDAK', 'FALSE', 'SALAH']);
    kunci = {};
    opsi.forEach((o, j) => { const t = tok[j]; if (t && T.has(t)) kunci[o.id] = true; else if (t && F.has(t)) kunci[o.id] = false; });
  }
  return {
    _baris: i + 2, jenjang: up(g('jenjang')), mapel: g('mapel'), tipe, stimulus: g('stimulus'), pertanyaan, opsi, kunci,
    label_kategori: label, bobot: Number(g('bobot')) || 1, pembahasan: g('pembahasan'),
  };
}

export function cekSoal(s: ReturnType<typeof barisKeSoal>): string | null {
  if (!['SD', 'SMP', 'SMA'].includes(s.jenjang)) return 'Jenjang harus SD/SMP/SMA';
  if (!s.pertanyaan) return 'Pertanyaan kosong';
  if (s.opsi.length < 2) return 'Minimal 2 opsi/pernyataan';
  if (s.tipe === 'pg' && !s.opsi.some((o) => o.id === s.kunci)) return 'Kunci PG tidak cocok dengan opsi';
  if (s.tipe === 'mcma' && !(s.kunci as string[]).length) return 'Kunci MCMA kosong';
  if (s.tipe === 'kategori' && Object.keys(s.kunci).length !== s.opsi.length) return `Kunci kategori harus ${s.opsi.length} nilai (mis. B,S,B)`;
  return null;
}

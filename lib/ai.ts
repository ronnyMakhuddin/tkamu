import type { Soal } from './types';

const KEY_LABEL: Record<string, string> = { pg: 'Pilihan ganda (satu jawaban benar)', mcma: 'Pilihan ganda kompleks (lebih dari satu jawaban benar)', kategori: 'Pilihan ganda kompleks kategori' };

function kunciTeks(s: Soal) {
  if (s.tipe === 'pg') return `Jawaban benar: ${s.kunci}`;
  if (s.tipe === 'mcma') return `Jawaban benar: ${(s.kunci as string[]).join(', ')}`;
  const k = s.kunci as Record<string, boolean>;
  return 'Kunci tiap pernyataan:\n' + s.opsi.map((o, i) => `${i + 1}. ${k[o.id] ? s.label_kategori[0] : s.label_kategori[1]}`).join('\n');
}

export function aiTersedia() { return !!process.env.OPENROUTER_API_KEY; }

/** Membuat pembahasan soal memakai OpenRouter (default: router model gratis `openrouter/free`). */
export async function buatPembahasan(s: Soal): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error('OPENROUTER_API_KEY belum diatur di Environment Variables');
  const opsi = s.tipe === 'kategori'
    ? `Pernyataan (pilih ${s.label_kategori[0]} / ${s.label_kategori[1]}):\n` + s.opsi.map((o, i) => `${i + 1}. ${o.teks}`).join('\n')
    : 'Pilihan:\n' + s.opsi.map((o) => `${o.id}. ${o.teks}`).join('\n');
  const prompt = `Jenjang: ${s.jenjang}${s.mapel ? `, Mata pelajaran: ${s.mapel}` : ''}\nTipe soal: ${KEY_LABEL[s.tipe]}\n${s.stimulus ? `Stimulus:\n${s.stimulus}\n` : ''}Soal:\n${s.pertanyaan}\n${opsi}\n${kunciTeks(s)}\n\nTuliskan pembahasan yang runtut, singkat, dan mudah dipahami siswa ${s.jenjang}. Jelaskan langkah demi langkah mengapa kunci itu benar dan mengapa pilihan lain kurang tepat. Gunakan LaTeX di antara tanda $...$ untuk rumus. Jangan mengulang soal. Maksimal 250 kata.`;
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 55_000);
  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST', signal: ctrl.signal,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'X-Title': 'CBT TKA' },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || 'openrouter/free',
        messages: [
          { role: 'system', content: 'Kamu adalah guru Indonesia yang ahli membuat pembahasan soal Tes Kemampuan Akademik (TKA). Jawab dalam Bahasa Indonesia.' },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `OpenRouter gagal (${res.status})`);
    const text: string = data?.choices?.[0]?.message?.content?.trim() || '';
    if (!text) throw new Error('AI tidak mengembalikan jawaban, coba lagi');
    return text.replace(/\\\(/g, '$').replace(/\\\)/g, '$');
  } finally { clearTimeout(t); }
}

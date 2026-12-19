'use client';
// Pembungkus kecil untuk Sakuga VFX core (public/sakuga/core.js, dimuat lewat <script>).
// Efek hanya hiasan: state selalu berubah lebih dulu, efek boleh tidak ada.
type FX = any;
const fx = (): FX | null => (typeof window !== 'undefined' ? (window as any).SakugaFX ?? null : null);

function center(el: Element | null | undefined) {
  const f = fx(); if (!f || !el) return null;
  return { f, c: f.at(el) as { x: number; y: number } };
}

/** Memilih jawaban: pop kecil + glint. */
export function fxPick(el?: Element | null) {
  const r = center(el); if (!r) return; const { f, c } = r;
  f.ring(c.x, c.y, { rx: 26, ry: 26, w: 4, life: 0.3 });
  f.ticks(c.x, c.y, { dir: -Math.PI / 2, n: 5, r: 22, len: 10, fan: 0.6, life: 0.35 });
}

/** Klik tombol biasa: カチッ kecil. */
export function fxClick(el?: Element | null) {
  const r = center(el); if (!r) return; const { f, c } = r;
  f.puff(c.x, c.y, { size: 6, n: 3, life: 0.35 });
}

/** Momen penting (mulai ujian, login berhasil): ポン. */
export function fxPop(el?: Element | null, word = 'pon') {
  const r = center(el); if (!r) return; const { f, c } = r;
  f.burst(c.x, c.y, { r: 46, life: 0.36 });
  f.ticks(c.x, c.y, { dir: -Math.PI / 2, n: 7, r: 36, len: 16, fan: 0.5, life: 0.5 });
  f.later(110, () => f.puff(c.x + 40, c.y - 26, { size: 8, n: 3, vx: 16, vy: -14 }));
  f.sfx(word, c.x + 30, c.y - 64, { size: 84, ...f.hollow() });
}

/** Selesai ujian: ドン besar. */
export function fxFinish(el?: Element | null) {
  const r = center(el); if (!r) return; const { f, c } = r;
  f.burst(c.x, c.y, { r: 80, life: 0.45 });
  f.lines(c.x - 70, c.y, { n: 6, dir: Math.PI, len: 50, life: 0.35 });
  f.lines(c.x + 70, c.y, { n: 6, dir: 0, len: 50, life: 0.35 });
  f.later(90, () => f.kira(c.x - 50, c.y - 40, { r: 12 }));
  f.sfx('don', c.x, c.y - 90, { size: 130 });
}

/** Peringatan pelanggaran: ゴゴゴゴ. */
export function fxWarn(el?: Element | null) {
  const r = center(el); if (!r) return; const { f, c } = r;
  f.wob(c.x - 40, c.y, { dir: 1, r: 18 });
  f.wob(c.x + 40, c.y, { dir: -1, r: 18 });
  f.sfx('gogo', c.x, c.y - 120, { size: 110, ...f.dotted() });
}

/** Tandai ragu-ragu: シュッ. */
export function fxSwish(el?: Element | null) {
  const r = center(el); if (!r) return; const { f, c } = r;
  f.slash(c.x, c.y, { len: 60, thick: 9, life: 0.3 });
}

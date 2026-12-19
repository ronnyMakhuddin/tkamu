'use client';
import { useRef, useState } from 'react';
import Rich from './Rich';

const RUMUS: [string, string][] = [
  ['a/b', '\\frac{a}{b}'], ['√', '\\sqrt{x}'], ['ⁿ√', '\\sqrt[n]{x}'], ['xⁿ', 'x^{n}'], ['xₙ', 'x_{n}'],
  ['×', '\\times'], ['÷', '\\div'], ['±', '\\pm'], ['≤', '\\le'], ['≥', '\\ge'], ['≠', '\\ne'], ['≈', '\\approx'],
  ['π', '\\pi'], ['°', '^{\\circ}'], ['∠', '\\angle'], ['△', '\\triangle'], ['∞', '\\infty'],
  ['Σ', '\\sum_{i=1}^{n}'], ['∫', '\\int_{a}^{b}'], ['lim', '\\lim_{x \\to 0}'], ['log', '\\log_{a} b'],
  ['sin', '\\sin \\theta'], ['cos', '\\cos \\theta'], ['tan', '\\tan \\theta'], ['vec', '\\vec{v}'],
  ['( )', '\\left( x \\right)'], ['matriks', '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}'], ['α', '\\alpha'], ['β', '\\beta'], ['θ', '\\theta'], ['Δ', '\\Delta'],
];

/** Kecilkan gambar di peramban agar database tetap ringan. */
export async function kompresGambar(file: File, max = 1200): Promise<Blob> {
  if (file.type === 'image/gif') return file;
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob((b) => ok(b || file), 'image/webp', 0.82));
}

export async function unggahGambar(file: File): Promise<string> {
  const blob = await kompresGambar(file);
  const fd = new FormData(); fd.append('file', new File([blob], 'gambar.webp', { type: blob.type || 'image/webp' }));
  const r = await fetch('/api/upload', { method: 'POST', body: fd });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || 'Gagal unggah');
  return d.url;
}

export default function RichEditor({ value, onChange, rows = 3, placeholder, compact }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string; compact?: boolean }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [math, setMath] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(!compact);

  function insert(before: string, after = '', ph = '') {
    const el = ta.current!; const s = el.selectionStart, e = el.selectionEnd;
    const sel = value.slice(s, e) || ph;
    const nv = value.slice(0, s) + before + sel + after + value.slice(e);
    onChange(nv);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, s + before.length + sel.length); });
  }

  async function onFile(f?: File) {
    if (!f) return; setBusy(true);
    try { const url = await unggahGambar(f); insert(`\n![gambar](${url})\n`); }
    catch (e: any) { alert(e.message); } finally { setBusy(false); if (file.current) file.current.value = ''; }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        <button type="button" className="btn btn-ghost btn-sm !px-3 font-black" onClick={() => insert('**', '**', 'tebal')}>B</button>
        <button type="button" className="btn btn-ghost btn-sm !px-3 italic" onClick={() => insert('*', '*', 'miring')}>I</button>
        <button type="button" className="btn btn-ghost btn-sm !px-3 underline" onClick={() => insert('__', '__', 'garis')}>U</button>
        <button type="button" className={`btn btn-sm ${math ? 'btn-pri' : 'btn-ghost'}`} onClick={() => setMath(!math)}>∑ Rumus</button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => file.current?.click()}>{busy ? 'Mengunggah…' : '🖼️ Gambar'}</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPreview(!preview)}>{preview ? '🙈 Pratinjau' : '👁️ Pratinjau'}</button>
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      </div>
      {math && (
        <div className="clay-inset p-2 flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-sun btn-sm" onClick={() => insert('$', '$', 'x^2')}>$ inline $</button>
          <button type="button" className="btn btn-sun btn-sm" onClick={() => insert('$$', '$$', 'x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}')}>$$ blok $$</button>
          {RUMUS.map(([l, t]) => (
            <button key={l} type="button" title={t} className="btn btn-ghost btn-sm !px-2.5 !py-1 !text-sm" onClick={() => insert(value.slice(0, ta.current?.selectionStart).split('$').length % 2 === 0 ? t : `$${t}$`)}>{l}</button>
          ))}
          <p className="w-full text-xs text-[var(--muted)] px-1">Tulis rumus LaTeX di antara tanda <code>$…$</code>. Contoh: <code>$\frac{1}{2} + \sqrt{9}$</code></p>
        </div>
      )}
      <textarea ref={ta} className="textarea" rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)}
        onPaste={(e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); onFile(f); } }} />
      {preview && value && <div className="clay-inset p-3 text-sm"><Rich text={value} /></div>}
    </div>
  );
}

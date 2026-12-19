import katex from 'katex';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function math(tex: string, display: boolean) {
  try { return katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: 'ignore', trust: false }); }
  catch { return `<code>${esc(tex)}</code>`; }
}

function safeUrl(u: string) {
  u = u.trim();
  if (u.startsWith('/api/images/') || /^https:\/\//i.test(u)) return u;
  return '';
}

function inline(text: string) {
  let h = esc(text);
  h = h.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => {
    const u = safeUrl(url.replace(/&amp;/g, '&'));
    return u ? `<img src="${esc(u)}" alt="${alt}" class="rt-img" loading="lazy" draggable="false"/>` : '';
  });
  h = h.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>').replace(/__([^_]+)__/g, '<u>$1</u>');
  return h.replace(/\n/g, '<br/>');
}

/**
 * Format teks soal:
 *  $...$ rumus inline, $$...$$ rumus blok (LaTeX / KaTeX)
 *  ![keterangan](url) gambar, **tebal**, *miring*, __garis bawah__, baris baru biasa.
 */
export function renderRich(src: string): string {
  if (!src) return '';
  let out = '';
  const re = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)/g;
  let last = 0; let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    out += inline(src.slice(last, m.index));
    const block = m[1] ?? m[2];
    out += block != null ? math(block, true) : math((m[3] ?? m[4])!, false);
    last = re.lastIndex;
  }
  return out + inline(src.slice(last));
}

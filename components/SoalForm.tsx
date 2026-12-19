'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import RichEditor from './RichEditor';
import SoalView from './SoalView';
import Rich from './Rich';
import { api } from '@/lib/client';
import { fxPop } from '@/lib/fx';
import { JENJANG, TIPE_LABEL, type Soal, type Tipe } from '@/lib/types';

const LABELS: [string, string][] = [['Benar', 'Salah'], ['Sesuai', 'Tidak Sesuai'], ['Ya', 'Tidak'], ['Fakta', 'Opini']];

const kosong = (): Partial<Soal> => ({
  jenjang: 'SD', tipe: 'pg', stimulus: '', pertanyaan: '', bobot: 1, pembahasan: '', mapel_id: null,
  opsi: ['A', 'B', 'C', 'D'].map((id) => ({ id, teks: '' })), kunci: '', label_kategori: ['Benar', 'Salah'],
});

export default function SoalForm({ id }: { id?: number }) {
  const [s, setS] = useState<Partial<Soal>>(kosong());
  const [mapel, setMapel] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    api('/api/admin/mapel').then(setMapel);
    if (id) api(`/api/admin/soal/${id}`).then(setS);
  }, [id]);

  const set = (p: Partial<Soal>) => setS((x) => ({ ...x, ...p }));

  function gantiTipe(t: Tipe) {
    if (t === s.tipe) return;
    const opsi = (s.opsi || []).map((o, i) => ({ ...o, id: t === 'kategori' ? `P${i + 1}` : String.fromCharCode(65 + i) }));
    set({ tipe: t, opsi, kunci: t === 'pg' ? '' : t === 'mcma' ? [] : Object.fromEntries(opsi.map((o) => [o.id, true])) });
  }
  function tambahOpsi() {
    const o = s.opsi || []; const nid = s.tipe === 'kategori' ? `P${o.length + 1}` : String.fromCharCode(65 + o.length);
    set({ opsi: [...o, { id: nid, teks: '' }], kunci: s.tipe === 'kategori' ? { ...(s.kunci as any), [nid]: true } : s.kunci });
  }
  function hapusOpsi(i: number) {
    const o = (s.opsi || []).filter((_, j) => j !== i).map((x, j) => ({ ...x, id: s.tipe === 'kategori' ? `P${j + 1}` : String.fromCharCode(65 + j) }));
    set({ opsi: o, kunci: s.tipe === 'pg' ? '' : s.tipe === 'mcma' ? [] : Object.fromEntries(o.map((x) => [x.id, true])) });
  }

  async function simpan(e: React.MouseEvent<HTMLButtonElement>, lagi = false) {
    const el = e.currentTarget; setBusy(true); setMsg('');
    try {
      const r = await api(id ? `/api/admin/soal/${id}` : '/api/admin/soal', { method: id ? 'PUT' : 'POST', body: s });
      fxPop(el);
      if (lagi) { setS({ ...kosong(), jenjang: s.jenjang, mapel_id: s.mapel_id, tipe: s.tipe }); setMsg('Tersimpan. Silakan tulis soal berikutnya.'); }
      else setTimeout(() => router.push('/admin/soal'), 300);
      return r;
    } catch (x: any) { setMsg(x.message); } finally { setBusy(false); }
  }

  async function aiPembahasan() {
    setAiBusy(true); setMsg('');
    try {
      const m = mapel.find((x) => x.id === Number(s.mapel_id));
      const r = await api(`/api/admin/soal/${id || 0}/pembahasan`, { body: { soal: { ...s, mapel: m?.nama } } });
      set({ pembahasan: r.pembahasan });
    } catch (x: any) { setMsg(x.message); } finally { setAiBusy(false); }
  }

  const mapelJ = mapel.filter((m) => m.jenjang === s.jenjang);

  return (
    <div className="grid xl:grid-cols-[1fr_420px] gap-6">
      <div className="clay p-6 space-y-5">
        <div className="grid sm:grid-cols-4 gap-3">
          <div><label className="label">Jenjang</label>
            <select className="select" value={s.jenjang} onChange={(e) => set({ jenjang: e.target.value as any, mapel_id: null })}>{JENJANG.map((j) => <option key={j}>{j}</option>)}</select></div>
          <div className="sm:col-span-2"><label className="label">Mata pelajaran</label>
            <select className="select" value={s.mapel_id ?? ''} onChange={(e) => set({ mapel_id: e.target.value ? Number(e.target.value) : null })}>
              <option value="">— pilih —</option>{mapelJ.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}
            </select></div>
          <div><label className="label">Bobot</label><input className="input" type="number" min={0.5} step={0.5} value={s.bobot} onChange={(e) => set({ bobot: Number(e.target.value) })} /></div>
        </div>
        <div>
          <label className="label">Tipe soal</label>
          <div className="grid sm:grid-cols-3 gap-2">
            {(Object.keys(TIPE_LABEL) as Tipe[]).map((t) => (
              <button key={t} type="button" onClick={() => gantiTipe(t)} className={`opt !p-3 text-sm font-bold`} data-on={s.tipe === t}>{TIPE_LABEL[t]}</button>
            ))}
          </div>
        </div>
        <div><label className="label">Stimulus / bacaan (opsional)</label><RichEditor compact value={s.stimulus || ''} onChange={(v) => set({ stimulus: v })} placeholder="Teks bacaan, tabel, atau gambar pendukung" /></div>
        <div><label className="label">Pertanyaan</label><RichEditor value={s.pertanyaan || ''} onChange={(v) => set({ pertanyaan: v })} rows={4} placeholder="Tulis pertanyaan. Rumus: $\frac{3}{4}$" /></div>

        {s.tipe === 'kategori' && (
          <div><label className="label">Label kategori</label>
            <div className="flex flex-wrap gap-2">{LABELS.map((l) => (
              <button key={l[0]} type="button" className={`btn btn-sm ${s.label_kategori?.[0] === l[0] ? 'btn-pri' : 'btn-ghost'}`} onClick={() => set({ label_kategori: l })}>{l[0]} / {l[1]}</button>
            ))}</div>
          </div>
        )}

        <div className="space-y-3">
          <label className="label">{s.tipe === 'kategori' ? 'Pernyataan & kuncinya' : s.tipe === 'mcma' ? 'Pilihan (centang SEMUA yang benar)' : 'Pilihan (pilih SATU kunci)'}</label>
          {(s.opsi || []).map((o, i) => (
            <div key={i} className="clay-sm p-3 flex gap-3 items-start">
              <div className="flex flex-col items-center gap-2 pt-1">
                <span className="font-black text-[var(--pri-d)]">{o.id}</span>
                {s.tipe === 'pg' && <input type="radio" className="w-5 h-5 accent-[var(--mint)]" checked={s.kunci === o.id} onChange={() => set({ kunci: o.id })} title="Kunci" />}
                {s.tipe === 'mcma' && <input type="checkbox" className="w-5 h-5 accent-[var(--mint)]" checked={(s.kunci as string[] || []).includes(o.id)}
                  onChange={(e) => { const k = new Set(s.kunci as string[]); e.target.checked ? k.add(o.id) : k.delete(o.id); set({ kunci: [...k].sort() }); }} title="Kunci" />}
              </div>
              <div className="flex-1"><RichEditor compact rows={2} value={o.teks} onChange={(v) => set({ opsi: s.opsi!.map((x, j) => (j === i ? { ...x, teks: v } : x)) })} /></div>
              <div className="flex flex-col gap-2">
                {s.tipe === 'kategori' && (
                  <select className="select !py-2 !w-36 text-sm" value={String((s.kunci as any)?.[o.id] ?? true)} onChange={(e) => set({ kunci: { ...(s.kunci as any), [o.id]: e.target.value === 'true' } })}>
                    <option value="true">{s.label_kategori?.[0]}</option><option value="false">{s.label_kategori?.[1]}</option>
                  </select>
                )}
                <button type="button" className="btn btn-ghost btn-sm text-[var(--red)]" onClick={() => hapusOpsi(i)} disabled={(s.opsi || []).length <= 2}>Hapus</button>
              </div>
            </div>
          ))}
          {(s.opsi || []).length < 8 && <button type="button" className="btn btn-ghost btn-sm" onClick={tambahOpsi}>+ Tambah {s.tipe === 'kategori' ? 'pernyataan' : 'pilihan'}</button>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label !mb-0">Pembahasan</label>
            <button type="button" className="btn btn-pink btn-sm" onClick={aiPembahasan} disabled={aiBusy}>{aiBusy ? 'AI menulis…' : '✨ Buat dengan AI'}</button>
          </div>
          <RichEditor compact value={s.pembahasan || ''} onChange={(v) => set({ pembahasan: v })} rows={4} placeholder="Penjelasan jawaban (boleh dibuat otomatis oleh AI lalu disunting)" />
        </div>

        {msg && <div className="chip chip-sun !rounded-2xl !py-2 !px-3 w-full">{msg}</div>}
        <div className="flex flex-wrap gap-3">
          <button className="btn btn-pri" disabled={busy} onClick={(e) => simpan(e)}>💾 Simpan</button>
          {!id && <button className="btn btn-mint" disabled={busy} onClick={(e) => simpan(e, true)}>Simpan & buat lagi</button>}
          <button className="btn btn-ghost" onClick={() => router.push('/admin/soal')}>Batal</button>
        </div>
      </div>
      <aside className="clay p-6 h-fit xl:sticky xl:top-6">
        <div className="flex items-center justify-between mb-4"><h3 className="font-extrabold">Pratinjau</h3><span className="chip chip-pri">{TIPE_LABEL[s.tipe as Tipe]}</span></div>
        <SoalView s={s as any} kunci={s.kunci} />
        {s.pembahasan && <div className="mt-4 clay-inset p-3 text-sm"><b>Pembahasan</b><Rich text={s.pembahasan} /></div>}
      </aside>
    </div>
  );
}

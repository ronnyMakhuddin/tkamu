'use client';
import { use, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PageHead from '@/components/PageHead';
import { api } from '@/lib/client';
import { fxPop } from '@/lib/fx';
import { JENJANG, TIPE_LABEL } from '@/lib/types';

const toLocal = (v?: string | null) => (v ? new Date(new Date(v).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);

export default function AturUjian({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [u, setU] = useState<any>(null);
  const [mapel, setMapel] = useState<any[]>([]);
  const [bank, setBank] = useState<any[]>([]);
  const [fm, setFm] = useState({ mapel_id: '', tipe: '', cari: '' });
  const [msg, setMsg] = useState('');
  const [berubah, setBerubah] = useState(false);
  const router = useRouter();

  useEffect(() => { api(`/api/admin/ujian/${id}`).then(setU); api('/api/admin/mapel').then(setMapel); }, [id]);
  useEffect(() => { if (u?.jenjang) api(`/api/admin/soal?jenjang=${u.jenjang}&limit=500`).then((d) => setBank(d.rows)); }, [u?.jenjang]);

  const terpilih = useMemo(() => new Set<number>(u?.soal_ids || []), [u?.soal_ids]);
  const tampil = bank.filter((s) => (!fm.mapel_id || String(s.mapel_id) === fm.mapel_id) && (!fm.tipe || s.tipe === fm.tipe) && (!fm.cari || s.pertanyaan.toLowerCase().includes(fm.cari.toLowerCase())));
  if (!u) return <div className="clay p-10">Memuat…</div>;
  const set = (p: any) => { setU({ ...u, ...p }); setBerubah(true); };
  const toggle = (sid: number) => set({ soal_ids: terpilih.has(sid) ? u.soal_ids.filter((x: number) => x !== sid) : [...u.soal_ids, sid] });

  async function simpan(e: React.MouseEvent<HTMLButtonElement>) {
    const el = e.currentTarget;
    try { await api(`/api/admin/ujian/${id}`, { method: 'PUT', body: u }); setBerubah(false); setMsg('Tersimpan ✔'); fxPop(el); } catch (x: any) { setMsg(x.message); }
  }
  async function hapus() { if (confirm('Hapus ujian beserta semua hasil peserta?')) { await api(`/api/admin/ujian/${id}`, { method: 'DELETE' }); router.push('/admin/ujian'); } }

  const Cek = ({ k, l, d }: { k: string; l: string; d?: string }) => (
    <label className="clay-sm p-3 flex gap-3 items-start cursor-pointer">
      <input type="checkbox" className="w-5 h-5 mt-0.5 accent-[var(--pri)]" checked={!!u[k]} onChange={(e) => set({ [k]: e.target.checked })} />
      <span><b className="text-sm">{l}</b>{d && <span className="block text-xs text-[var(--muted)]">{d}</span>}</span>
    </label>
  );

  return (
    <>
      <PageHead title={u.nama} sub="Pengaturan ujian">
        <Link href={`/pratinjau/${id}`} target="_blank" className="btn btn-ghost" onClick={(e) => { if (berubah) { e.preventDefault(); setMsg('Simpan dulu perubahannya, lalu buka pratinjau.'); } }}>👁️ Pratinjau</Link>
        <Link href={`/admin/ujian/${id}/monitor`} className="btn btn-ghost">📡 Monitor</Link>
        <button className="btn btn-pri" onClick={simpan}>💾 Simpan</button>
      </PageHead>
      {msg && <div className="chip chip-sun !rounded-2xl !py-2 !px-3 mb-4">{msg}</div>}
      <div className="grid xl:grid-cols-[420px_1fr] gap-6">
        <div className="clay p-6 space-y-4 h-fit">
          <div><label className="label">Nama ujian</label><input className="input" value={u.nama} onChange={(e) => set({ nama: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Jenjang</label><select className="select" value={u.jenjang} onChange={(e) => set({ jenjang: e.target.value, soal_ids: [] })}>{JENJANG.map((j) => <option key={j}>{j}</option>)}</select></div>
            <div><label className="label">Durasi (menit)</label><input className="input" type="number" min={1} value={u.durasi_menit} onChange={(e) => set({ durasi_menit: Number(e.target.value) })} /></div>
          </div>
          <div><label className="label">Mapel</label><select className="select" value={u.mapel_id ?? ''} onChange={(e) => set({ mapel_id: e.target.value ? Number(e.target.value) : null })}><option value="">—</option>{mapel.filter((m) => m.jenjang === u.jenjang).map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}</select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Dibuka</label><input className="input !text-sm" type="datetime-local" value={toLocal(u.mulai)} onChange={(e) => set({ mulai: fromLocal(e.target.value) })} /></div>
            <div><label className="label">Ditutup</label><input className="input !text-sm" type="datetime-local" value={toLocal(u.selesai)} onChange={(e) => set({ selesai: fromLocal(e.target.value) })} /></div>
          </div>
          <div><label className="label">Batas pengulangan per siswa (0 = tanpa batas)</label><input className="input" type="number" min={0} value={u.maks_percobaan} onChange={(e) => set({ maks_percobaan: Number(e.target.value) })} /></div>
          <div><label className="label">Batas pelanggaran sebelum terkunci (0 = tidak dikunci)</label><input className="input" type="number" min={0} value={u.maks_pelanggaran} onChange={(e) => set({ maks_pelanggaran: Number(e.target.value) })} /></div>
          <div><label className="label">Petunjuk untuk siswa</label><textarea className="textarea !font-sans" value={u.keterangan} onChange={(e) => set({ keterangan: e.target.value })} /></div>
          <div className="grid gap-2">
            <Cek k="aktif" l="Ujian aktif" d="Tampil di halaman siswa" />
            <Cek k="acak_soal" l="Acak urutan soal" d="Tiap siswa mendapat urutan berbeda" />
            <Cek k="acak_opsi" l="Acak pilihan jawaban" d="Untuk PG dan MCMA" />
            <Cek k="skor_parsial" l="Skor parsial" d="MCMA/kategori dinilai sebagian bila tidak semua benar" />
            <Cek k="tampil_nilai" l="Tampilkan nilai ke siswa" />
            <Cek k="tampil_pembahasan" l="Buka kunci & pembahasan di riwayat siswa" d="Termasuk tombol pembahasan AI" />
          </div>
          <button className="btn btn-red btn-sm" onClick={hapus}>Hapus ujian</button>
        </div>
        <div className="clay p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-extrabold">Pilih soal <span className="chip chip-pri ml-2">{u.soal_ids.length} dipilih</span></h3>
            <div className="flex gap-2">
              <button className="btn btn-ghost btn-sm" onClick={() => set({ soal_ids: [...new Set([...u.soal_ids, ...tampil.map((s) => s.id)])] })}>Pilih semua yang tampil</button>
              <button className="btn btn-ghost btn-sm" onClick={() => set({ soal_ids: [] })}>Kosongkan</button>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-2 mb-4">
            <select className="select" value={fm.mapel_id} onChange={(e) => setFm({ ...fm, mapel_id: e.target.value })}><option value="">Semua mapel</option>{mapel.filter((m) => m.jenjang === u.jenjang).map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}</select>
            <select className="select" value={fm.tipe} onChange={(e) => setFm({ ...fm, tipe: e.target.value })}><option value="">Semua tipe</option>{Object.entries(TIPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <input className="input" placeholder="Cari…" value={fm.cari} onChange={(e) => setFm({ ...fm, cari: e.target.value })} />
          </div>
          <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
            {tampil.map((s) => (
              <label key={s.id} className="opt !p-3 text-sm" data-on={terpilih.has(s.id)}>
                <input type="checkbox" className="w-5 h-5 mt-0.5 accent-[var(--pri)]" checked={terpilih.has(s.id)} onChange={() => toggle(s.id)} />
                <span className="flex-1 min-w-0"><span className="flex gap-1.5 mb-1"><span className="font-black text-[var(--muted)]">#{s.id}</span><span className="chip chip-gray">{TIPE_LABEL[s.tipe as keyof typeof TIPE_LABEL]}</span>{s.mapel && <span className="chip chip-gray">{s.mapel}</span>}</span>
                  <span className="line-clamp-2">{s.pertanyaan.replace(/!\[[^\]]*\]\([^)]*\)/g, '🖼️')}</span></span>
              </label>
            ))}
            {!tampil.length && <p className="text-[var(--muted)] text-sm">Tidak ada soal {u.jenjang} yang cocok.</p>}
          </div>
        </div>
      </div>
    </>
  );
}

'use client';
import { useState } from 'react';
import PageHead from '@/components/PageHead';
import { api } from '@/lib/client';

export default function Pengaturan() {
  const [p, setP] = useState({ password_lama: '', password_baru: '' });
  const [n, setN] = useState({ tambah_username: '', password_baru: '' });
  const [msg, setMsg] = useState('');
  const go = async (body: any) => { try { await api('/api/auth/admin', { method: 'PUT', body }); setMsg('Berhasil disimpan ✔'); } catch (e: any) { setMsg(e.message); } };
  return (
    <>
      <PageHead title="Pengaturan" />
      {msg && <div className="chip chip-sun !rounded-2xl !py-2 !px-3 mb-4">{msg}</div>}
      <div className="grid md:grid-cols-2 gap-6 max-w-4xl">
        <div className="clay p-6 space-y-3">
          <h3 className="font-extrabold">Ganti password saya</h3>
          <input className="input" type="password" placeholder="Password lama" value={p.password_lama} onChange={(e) => setP({ ...p, password_lama: e.target.value })} />
          <input className="input" type="password" placeholder="Password baru (min 6)" value={p.password_baru} onChange={(e) => setP({ ...p, password_baru: e.target.value })} />
          <button className="btn btn-pri" onClick={() => go(p)}>Simpan</button>
        </div>
        <div className="clay p-6 space-y-3">
          <h3 className="font-extrabold">Tambah admin / pengawas</h3>
          <input className="input" placeholder="Username" value={n.tambah_username} onChange={(e) => setN({ ...n, tambah_username: e.target.value })} />
          <input className="input" type="password" placeholder="Password (min 6)" value={n.password_baru} onChange={(e) => setN({ ...n, password_baru: e.target.value })} />
          <button className="btn btn-mint" onClick={() => go(n)}>Tambah</button>
        </div>
        <div className="clay p-6 md:col-span-2 text-sm space-y-1">
          <h3 className="font-extrabold mb-2">Pembahasan AI</h3>
          <p>Pembahasan dibuat lewat <b>OpenRouter</b> dengan model gratis (<code>openrouter/free</code>). Atur variabel <code>OPENROUTER_API_KEY</code> di Vercel → Settings → Environment Variables. Model lain bisa dipilih lewat <code>OPENROUTER_MODEL</code>.</p>
        </div>
      </div>
    </>
  );
}

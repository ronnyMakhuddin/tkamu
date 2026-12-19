export const tgl = (v?: string | null) => (v ? new Date(v).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
export const JENIS_LANGGAR: Record<string, string> = {
  pindah_tab: 'Pindah tab / aplikasi', keluar_fullscreen: 'Keluar layar penuh', blur: 'Jendela tidak fokus', devtools: 'Membuka DevTools',
  salin: 'Mencoba menyalin/menempel', klik_kanan: 'Klik kanan', shortcut: 'Tombol pintas terlarang', layar_terbagi: 'Layar terbagi / jendela diperkecil',
  login_ulang: 'Login dari perangkat lain', cetak: 'Mencoba mencetak/tangkap layar', lainnya: 'Lainnya',
};

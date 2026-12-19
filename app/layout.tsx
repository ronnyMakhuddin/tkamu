import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Plus_Jakarta_Sans } from 'next/font/google';
import 'katex/dist/katex.min.css';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', weight: ['400', '500', '600', '700', '800'] });

export const metadata: Metadata = {
  title: 'CBT TKA — Tes Kemampuan Akademik',
  description: 'Computer Based Test TKA jenjang SD, SMP, dan SMA — by Ronny Makhfuddin Akbar',
  authors: [{ name: 'Ronny Makhfuddin Akbar' }],
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#EEF0FB' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body>
        {children}
        <Script src="/sakuga/core.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}

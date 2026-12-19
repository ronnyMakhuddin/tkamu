export const PEMBUAT = 'Ronny Makhfuddin Akbar';

export default function Credit({ className = '' }: { className?: string }) {
  return (
    <p className={`text-xs text-[var(--muted)] ${className}`}>
      CBT TKA · by <b className="text-[var(--pri-d)]">{PEMBUAT}</b>
    </p>
  );
}

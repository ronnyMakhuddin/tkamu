import { renderRich } from '@/lib/rich';

export default function Rich({ text, className = '' }: { text: string; className?: string }) {
  return <div className={`rich ${className}`} dangerouslySetInnerHTML={{ __html: renderRich(text) }} />;
}

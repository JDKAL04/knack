'use client';

import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/context';

/** Opens the dashboard with the demo's data, even if this browser holds the visitor's own. */
export function DemoLink({ className, children }: { className?: string; children: React.ReactNode }) {
  const router = useRouter();
  const { setMode } = useApp();
  return (
    <button className={className} onClick={async () => { await setMode('demo'); router.push('/dashboard'); }}>
      {children}
    </button>
  );
}

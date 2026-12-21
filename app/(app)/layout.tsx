'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, TrendingUp, Compass, Settings,
  Upload, ArrowRight, LogOut, Target, Sliders,
} from 'lucide-react';
import { useApp } from '@/lib/context';
import { DEMO_ONLY } from '@/lib/demo-only';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard',  icon: LayoutDashboard },
  { href: '/portfolio', label: 'Portfolio',   icon: TrendingUp },
  { href: '/goals',     label: 'Goals',       icon: Target },
  { href: '/insights',  label: 'Insights',    icon: Compass },
  { href: '/scenarios', label: 'What If',     icon: Sliders },
  { href: '/settings',  label: 'Settings',    icon: Settings },
];

// Mobile tab bar shows only the 5 most important items
const MOBILE_ITEMS = NAV_ITEMS.filter(n =>
  ['/dashboard', '/portfolio', '/insights', '/goals', '/settings'].includes(n.href)
);

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, setMode, isLoading, hasMyData } = useApp();

  const isDemo = mode === 'demo';

  const switchToDemo = () => {
    setMode('demo');
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)' }}>

      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 z-40 border-b h-14 flex items-center px-4 gap-3"
        style={{ borderColor: 'var(--border)', background: 'rgba(11,11,15,0.92)', backdropFilter: 'blur(12px)' }}>

        <Link href="/" className="font-bold text-base tracking-tight shrink-0 mr-2" style={{ color: 'var(--text-primary)' }}>
          Knack
        </Link>

        {/* Demo badge + banner */}
        <AnimatePresence>
          {isDemo && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="flex items-center gap-2 flex-1 min-w-0"
            >
              <span className="badge-demo shrink-0">Demo data</span>
              <span className="text-xs hidden sm:block truncate" style={{ color: 'var(--text-faint)' }}>
                Made-up data for a fictional person, Arjun Mehta
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="ml-auto flex items-center gap-2">
          {isDemo && DEMO_ONLY ? null : isDemo && hasMyData ? (
            <button
              onClick={() => setMode('mydata')}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors"
              style={{ background: 'var(--indigo)', color: '#fff' }}
            >
              Back to my data
              <ArrowRight size={12} />
            </button>
          ) : isDemo ? (
            <Link
              href="/connect"
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors"
              style={{ background: 'var(--indigo)', color: '#fff' }}
            >
              Use my data
              <ArrowRight size={12} />
            </Link>
          ) : (
            <button
              onClick={switchToDemo}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
            >
              <LogOut size={12} />
              Back to demo
            </button>
          )}
        </div>
      </header>

      {/* ── Body: sidebar + content ───────────────────────────────────────── */}
      <div className="flex flex-1 pt-14">

        {/* Sidebar (desktop) */}
        <aside className="hidden md:flex flex-col w-56 shrink-0 fixed left-0 bottom-0 top-14 border-r overflow-y-auto"
          style={{ borderColor: 'var(--border)', background: 'var(--bg)' }}>

          <nav className="flex-1 p-3 space-y-0.5">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
              return (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors"
                  style={{
                    background: active ? 'var(--indigo-glow)' : 'transparent',
                    color: active ? 'var(--indigo)' : 'var(--text-muted)',
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  <Icon size={16} />
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Upload CTA in sidebar */}
          {!DEMO_ONLY && (
            <div className="p-3 border-t" style={{ borderColor: 'var(--border)' }}>
              <Link
                href="/connect"
                className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-medium transition-colors"
                style={{ background: 'var(--indigo-glow)', color: 'var(--indigo)' }}
              >
                <Upload size={14} />
                {hasMyData ? 'Add more data' : 'Upload my data'}
              </Link>
            </div>
          )}
        </aside>

        {/* Main content */}
        <main className="flex-1 md:ml-56 min-w-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="skeleton h-24 rounded-xl" />
              ))}
            </div>
          ) : (
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="p-4 md:p-6 pb-24 md:pb-6"
            >
              {children}
            </motion.div>
          )}
        </main>
      </div>

      {/* ── Bottom nav (mobile) ───────────────────────────────────────────── */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t flex"
        style={{ borderColor: 'var(--border)', background: 'rgba(11,11,15,0.96)', backdropFilter: 'blur(12px)' }}>
        {MOBILE_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className="flex-1 flex flex-col items-center gap-0.5 py-2 text-xs transition-colors"
              style={{ color: active ? 'var(--indigo)' : 'var(--text-faint)' }}
            >
              <Icon size={20} />
              <span className="text-[10px]">{label}</span>
            </Link>
          );
        })}
      </nav>

    </div>
  );
}

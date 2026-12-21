'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Trash2, Upload, LogOut, Info, Database, ShieldCheck } from 'lucide-react';
import { useApp } from '@/lib/context';
import { DEMO_ONLY } from '@/lib/demo-only';

const STAGGER = { show: { transition: { staggerChildren: 0.07 } } };
const FADE_UP = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

function SettingRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 py-4 border-b last:border-0"
      style={{ borderColor: 'var(--border)' }}>
      <div className="min-w-0">
        <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</p>
        {description && <p className="text-xs mt-0.5" style={{ color: 'var(--text-faint)' }}>{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { mode, setMode, hasMyData, dataSet, clearDataSet, isAuthenticated, authRequired, logout, goals } = useApp();

  const handleClearData = () => {
    clearDataSet();
    router.push('/dashboard');
  };

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <motion.div initial="hidden" animate="show" variants={STAGGER} className="max-w-lg space-y-6">

      <motion.div variants={FADE_UP}>
        <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>Settings</h1>
      </motion.div>

      {/* Data mode */}
      <motion.div variants={FADE_UP} className="card p-5">
        <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Data Mode</h2>

        <SettingRow
          label="Active mode"
          description={mode === 'demo' ? 'Viewing curated sample data for Arjun Mehta' : 'Viewing your uploaded data'}
        >
          <span className={`text-xs px-2 py-1 rounded-full font-medium ${mode === 'demo' ? 'badge-demo' : ''}`}
            style={mode === 'mydata' ? { background: 'var(--positive-bg)', color: 'var(--positive)', border: '1px solid rgba(34,197,94,0.25)', fontSize: 11 } : {}}>
            {mode === 'demo' ? 'Demo data' : 'My data'}
          </span>
        </SettingRow>

        {mode === 'demo' && !DEMO_ONLY && (
          <SettingRow label="Use my data" description={hasMyData ? 'Go back to the data saved in this browser' : 'Upload your bank statement or tradebook'}>
            <button
              onClick={() => (hasMyData ? setMode('mydata') : router.push('/connect'))}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium"
              style={{ background: 'var(--indigo)', color: '#fff' }}
            >
              {!hasMyData && <Upload size={12} />}
              {hasMyData ? 'Show my data' : 'Upload'}
            </button>
          </SettingRow>
        )}

        {hasMyData && (
          <SettingRow
            label="Clear my data"
            description="Removes uploaded data from IndexedDB and returns to demo"
          >
            <button
              onClick={handleClearData}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors"
              style={{ borderColor: 'var(--negative)', color: 'var(--negative)', background: 'var(--negative-bg)' }}
            >
              <Trash2 size={12} />
              Clear data
            </button>
          </SettingRow>
        )}
      </motion.div>

      {/* Upload status */}
      {mode === 'mydata' && dataSet && (
        <motion.div variants={FADE_UP} className="card p-5">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Current Data</h2>
          <div className="space-y-2 text-sm" style={{ color: 'var(--text-muted)' }}>
            <div className="flex justify-between">
              <span>Transactions</span>
              <span className="tabular-nums" style={{ color: 'var(--text-primary)' }}>{dataSet.transactions.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Holdings</span>
              <span className="tabular-nums" style={{ color: 'var(--text-primary)' }}>{dataSet.holdings.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Trades</span>
              <span className="tabular-nums" style={{ color: 'var(--text-primary)' }}>{dataSet.trades.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Goals set</span>
              <span className="tabular-nums" style={{ color: 'var(--text-primary)' }}>{goals.length}</span>
            </div>
          </div>
          <div className="flex items-start gap-2 mt-4 p-3 rounded-lg" style={{ background: 'var(--bg)' }}>
            <Database size={13} style={{ color: 'var(--positive)', marginTop: 2, flexShrink: 0 }} />
            <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
              Data is persisted in browser IndexedDB — it survives tab closes and restarts. It is cleared only when you click &quot;Clear my data&quot;.
            </p>
          </div>
        </motion.div>
      )}

      {/* Auth / session */}
      {authRequired && (
        <motion.div variants={FADE_UP} className="card p-5">
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Session</h2>
          <SettingRow
            label="Owner session"
            description={isAuthenticated ? 'Authenticated — PIN entered, valid for 7 days' : 'Not authenticated'}
          >
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <ShieldCheck size={13} style={{ color: 'var(--positive)' }} />
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  <LogOut size={12} />
                  Sign out
                </button>
              </div>
            ) : (
              <button
                onClick={() => router.push('/login')}
                className="text-xs px-3 py-1.5 rounded-lg font-medium"
                style={{ background: 'var(--indigo)', color: '#fff' }}
              >
                Sign in
              </button>
            )}
          </SettingRow>
        </motion.div>
      )}

      {/* About */}
      <motion.div variants={FADE_UP} className="card p-5">
        <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>About</h2>
        <SettingRow label="Version" description="Knack v1.0">
          <span className="text-xs tabular-nums" style={{ color: 'var(--text-faint)' }}>v1.0.0</span>
        </SettingRow>
        <SettingRow label="Disclaimer">
          <Info size={14} style={{ color: 'var(--text-faint)' }} />
        </SettingRow>
      </motion.div>

      {/* Disclaimer */}
      <motion.div variants={FADE_UP} className="text-xs leading-relaxed p-4 rounded-xl border"
        style={{ borderColor: 'var(--border)', color: 'var(--text-faint)', background: 'var(--surface)' }}>
        Knack describes patterns in spending and investing. It gives no investment advice or recommendations and is
        not registered with SEBI as an investment adviser.
      </motion.div>

    </motion.div>
  );
}

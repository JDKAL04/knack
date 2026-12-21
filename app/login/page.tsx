'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useApp } from '@/lib/context';

function LoginForm() {
  const router = useRouter();
  const { setMode, authRequired } = useApp();

  const [pin, setPin] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      if (res.ok) {
        router.push('/connect');
      } else {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? 'Invalid PIN');
      }
    } catch {
      setError('Network error — please try again');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card p-8 space-y-6">
      <div className="text-center">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4"
          style={{ background: 'var(--indigo-glow)' }}>
          <Lock size={20} style={{ color: 'var(--indigo)' }} />
        </div>
        <h1 className="text-xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
          Knack
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          {authRequired ? 'Enter your owner PIN to continue' : 'Single-owner personal finance analysis'}
        </p>
      </div>

      <div className="p-4 rounded-xl text-sm space-y-2"
        style={{ background: 'var(--indigo-glow)', border: '1px solid rgba(108,92,231,0.2)', color: 'var(--text-muted)' }}>
        <p>
          <strong style={{ color: 'var(--indigo)' }}>Personal use only.</strong>{' '}
          Knack describes patterns in your own spending and investing. It gives no advice.
        </p>
      </div>

      {authRequired && (
        <div className="space-y-2">
          <label className="text-xs block" style={{ color: 'var(--text-muted)' }}>Owner PIN</label>
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              value={pin}
              onChange={e => setPin(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleContinue()}
              className="w-full rounded-lg px-3 py-2.5 text-sm border pr-10"
              style={{ background: 'var(--bg)', borderColor: error ? 'var(--negative)' : 'var(--border)', color: 'var(--text-primary)' }}
              placeholder="Enter PIN"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShow(s => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-faint)' }}
            >
              {show ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          {error && (
            <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--negative)' }}>
              <AlertCircle size={12} />
              {error}
            </div>
          )}
          <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
            Set <code className="px-1 rounded" style={{ background: 'var(--surface-hover)' }}>OWNER_PIN</code> in your{' '}
            <code className="px-1 rounded" style={{ background: 'var(--surface-hover)' }}>.env</code> file.
          </p>
        </div>
      )}

      <button
        onClick={handleContinue}
        disabled={loading || (authRequired && !pin)}
        className="w-full py-3 rounded-xl font-semibold text-sm transition-colors disabled:opacity-50"
        style={{ background: 'var(--indigo)', color: '#fff' }}
      >
        {loading ? 'Verifying…' : 'Continue to upload'}
      </button>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t" style={{ borderColor: 'var(--border)' }} />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="px-2" style={{ background: 'var(--surface)', color: 'var(--text-faint)' }}>or</span>
        </div>
      </div>

      <button
        onClick={() => { setMode('demo'); router.push('/dashboard'); }}
        className="w-full py-3 rounded-xl text-sm border transition-colors"
        style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
      >
        Try the demo instead
      </button>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4" style={{ background: 'var(--bg)' }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-sm"
      >
        <Link href="/" className="flex items-center gap-2 mb-8 text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
          <ArrowLeft size={14} />
          Back
        </Link>

        <LoginForm />

        <p className="text-center text-xs mt-4" style={{ color: 'var(--text-faint)' }}>
          Your PDF is parsed in-browser. Nothing is uploaded to any server.
        </p>
      </motion.div>
    </div>
  );
}

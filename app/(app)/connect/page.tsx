'use client';

import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Upload, FileText, BarChart2, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useApp } from '@/lib/context';
import { parseStatementPdf } from '@/lib/parsers/pdf';
import { SUPPORTED_BANKS, type SupportedBank } from '@/lib/parsers/index';
import { SUPPORTED_BROKERS, parseTradebook, type SupportedBroker } from '@/lib/parsers/tradebook/index';
import { readTable } from '@/lib/parsers/tradebook/file';
import { addStatement, addTradebook } from '@/lib/uploads';

const STAGGER = { show: { transition: { staggerChildren: 0.07 } } };
const FADE_UP = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

export default function ConnectPage() {
  const router = useRouter();
  const { saveUpload, termsAccepted, acceptTerms } = useApp();

  const [step, setStep] = useState<'terms' | 'upload' | 'parsing' | 'done' | 'error'>('terms');
  const [bank, setBank] = useState<SupportedBank>('hdfc');
  const [broker, setBroker] = useState<SupportedBroker>('zerodha');
  const [parseMsg, setParseMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [added, setAdded] = useState('');
  const [totals, setTotals] = useState('');
  const [unread, setUnread] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const csvRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setStep('parsing');
    setParseMsg('Reading PDF in-browser…');
    try {
      const statement = await parseStatementPdf(await file.arrayBuffer(), bank);
      const data = await saveUpload((stored) => addStatement(stored, statement));
      setAdded(`${statement.transactions.length} transactions`);
      setTotals(`${data.transactions.length} transactions and ${data.trades.length} trades`);
      setUnread(statement.parseErrors);
      setStep('done');
    } catch (err) {
      setErrorMsg((err as Error).message);
      setStep('error');
    }
  }, [bank, saveUpload]);

  const handleTradebook = useCallback(async (file: File) => {
    setStep('parsing');
    setParseMsg('Reading tradebook…');
    try {
      const tradebook = parseTradebook(await readTable(file), broker);
      if (tradebook.trades.length === 0) {
        throw new Error(tradebook.derivatives
          ? 'This file has only futures and options trades. Knack covers shares only, so nothing was added.'
          : 'No trades found in this file. Check that you selected the correct broker format.');
      }
      const data = await saveUpload((stored) => addTradebook(stored, tradebook));
      const leftOut = tradebook.derivatives ? ` and left out ${tradebook.derivatives} in futures and options, because Knack covers shares only` : '';
      setAdded(`${tradebook.trades.length} trades${leftOut}`);
      setTotals(`${data.transactions.length} transactions and ${data.trades.length} trades`);
      setUnread(tradebook.parseErrors);
      setStep('done');
    } catch (err) {
      setErrorMsg((err as Error).message);
      setStep('error');
    }
  }, [broker, saveUpload]);

  if (step === 'terms' && !termsAccepted) {
    return (
      <motion.div initial="hidden" animate="show" variants={STAGGER} className="max-w-lg mx-auto space-y-6">
        <motion.div variants={FADE_UP}>
          <h1 className="text-xl font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>Before you continue</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Read and accept the terms to upload your own data.
          </p>
        </motion.div>

        <motion.div variants={FADE_UP} className="card p-5 text-sm space-y-3" style={{ color: 'var(--text-muted)' }}>
          <p><strong style={{ color: 'var(--text-primary)' }}>Personal use only.</strong> Knack describes patterns in your own data. It gives no investment advice or recommendations and is not registered with SEBI as an investment adviser.</p>
          <p><strong style={{ color: 'var(--text-primary)' }}>Data stays local.</strong> Bank statement PDFs are parsed entirely in your browser and are never uploaded to any server. Only the transactions and trades read from them are stored, in this browser, until you clear them in Settings.</p>
          <p><strong style={{ color: 'var(--text-primary)' }}>Your decisions.</strong> Nothing in Knack tells you what to buy, sell or cancel.</p>
        </motion.div>

        <motion.div variants={FADE_UP} className="flex gap-3">
          <button
            onClick={() => { acceptTerms(); setStep('upload'); }}
            className="flex-1 py-3 rounded-xl font-semibold text-sm transition-colors"
            style={{ background: 'var(--indigo)', color: '#fff' }}
          >
            I understand — continue
          </button>
          <button
            onClick={() => router.push('/dashboard')}
            className="py-3 px-5 rounded-xl text-sm border transition-colors"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            Cancel
          </button>
        </motion.div>
      </motion.div>
    );
  }

  if (step === 'terms') { setStep('upload'); }

  if (step === 'parsing') {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <Loader2 size={32} className="animate-spin" style={{ color: 'var(--indigo)' }} />
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{parseMsg || 'Parsing in browser…'}</p>
      </div>
    );
  }

  if (step === 'done') {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-lg mx-auto space-y-6">
        <div className="card p-8 text-center">
          <CheckCircle2 size={40} className="mx-auto mb-4" style={{ color: 'var(--positive)' }} />
          <h2 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Uploaded successfully</h2>
          <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
            Added {added}. You now have {totals}, stored only in this browser.
          </p>
          {unread.length > 0 && (
            <details className="text-sm text-left mb-6" style={{ color: 'var(--text-muted)' }}>
              <summary className="cursor-pointer" style={{ color: 'var(--negative)' }}>
                {unread.length} {unread.length === 1 ? 'row' : 'rows'} could not be read and {unread.length === 1 ? 'is' : 'are'} not included
              </summary>
              <ul className="mt-2 space-y-1 text-xs">{unread.map((row, i) => <li key={i}>{row}</li>)}</ul>
            </details>
          )}
          <button
            onClick={() => router.push('/dashboard')}
            className="w-full py-3 rounded-xl font-semibold text-sm"
            style={{ background: 'var(--indigo)', color: '#fff' }}
          >
            View my dashboard →
          </button>
          <button
            onClick={() => setStep('upload')}
            className="w-full mt-3 py-3 rounded-xl text-sm border"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            Add another file
          </button>
        </div>
      </motion.div>
    );
  }

  if (step === 'error') {
    return (
      <div className="max-w-lg mx-auto space-y-4">
        <div className="card p-6">
          <div className="flex items-start gap-3">
            <AlertCircle size={20} style={{ color: 'var(--negative)', flexShrink: 0 }} />
            <div>
              <p className="font-semibold text-sm mb-1" style={{ color: 'var(--negative)' }}>Could not read this file</p>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{errorMsg}</p>
              <p className="text-xs mt-2" style={{ color: 'var(--text-faint)' }}>
                Supported banks: HDFC, ICICI, SBI, Axis, Kotak. Digital/text PDFs only — scanned PDFs are not supported.
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={() => { setStep('upload'); setErrorMsg(''); }}
          className="text-sm" style={{ color: 'var(--indigo)' }}
        >
          ← Try again
        </button>
      </div>
    );
  }

  // Upload step
  return (
    <motion.div initial="hidden" animate="show" variants={STAGGER} className="max-w-xl mx-auto space-y-6">

      <motion.div variants={FADE_UP}>
        <h1 className="text-xl font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>Upload your data</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Parsed entirely in your browser. Nothing is uploaded to any server.
        </p>
      </motion.div>

      {/* Bank statement upload */}
      <motion.div variants={FADE_UP} className="card p-5 space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <FileText size={16} style={{ color: 'var(--indigo)' }} />
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Bank Statement PDF</h2>
        </div>

        <div>
          <label className="block text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Select your bank</label>
          <select
            value={bank}
            onChange={e => setBank(e.target.value as SupportedBank)}
            className="w-full rounded-lg px-3 py-2 text-sm border"
            style={{ background: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          >
            {SUPPORTED_BANKS.map(b => (
              <option key={b.id} value={b.id}>{b.label}</option>
            ))}
          </select>
        </div>

        <div
          className="border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors hover:border-indigo-500"
          style={{ borderColor: 'var(--border)' }}
          onClick={() => fileRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={e => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f?.type === 'application/pdf') handleFile(f);
          }}
        >
          <Upload size={24} className="mx-auto mb-3" style={{ color: 'var(--text-faint)' }} />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Drop your statement here</p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-faint)' }}>or click to browse · Digital PDFs only</p>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
          />
        </div>

        <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
          Supported: HDFC, ICICI, SBI, Axis, Kotak. Scanned/image PDFs are not supported.
        </p>
      </motion.div>

      {/* Tradebook CSV upload */}
      <motion.div variants={FADE_UP} className="card p-5 space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <BarChart2 size={16} style={{ color: 'var(--indigo)' }} />
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Tradebook (CSV or Excel)</h2>
        </div>

        <div>
          <label className="block text-xs mb-2" style={{ color: 'var(--text-muted)' }}>Select your broker</label>
          <select
            value={broker}
            onChange={e => setBroker(e.target.value as SupportedBroker)}
            className="w-full rounded-lg px-3 py-2 text-sm border"
            style={{ background: 'var(--bg)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          >
            {SUPPORTED_BROKERS.map(b => (
              <option key={b.id} value={b.id}>{b.label}</option>
            ))}
          </select>
          <p className="text-xs mt-1.5" style={{ color: 'var(--text-faint)' }}>
            {SUPPORTED_BROKERS.find(b => b.id === broker)?.fileHint}
          </p>
        </div>

        <div
          className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors hover:border-indigo-500"
          style={{ borderColor: 'var(--border)' }}
          onClick={() => csvRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={e => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f) handleTradebook(f);
          }}
        >
          <Upload size={22} className="mx-auto mb-2" style={{ color: 'var(--text-faint)' }} />
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Drop your tradebook here</p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-faint)' }}>or click to browse · CSV or Excel · Shares only</p>
          <input
            ref={csvRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) handleTradebook(f); }}
          />
        </div>
      </motion.div>

    </motion.div>
  );
}

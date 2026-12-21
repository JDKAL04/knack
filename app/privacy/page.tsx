import Link from 'next/link';

const SECTIONS = [
  ['Your files', 'Bank statements and tradebooks are read inside your browser. The files are never uploaded and never kept.'],
  ['What is saved', 'The transactions and trades read from your files, your goals and a few settings are saved in this browser only, so they are there when you come back. Settings → Clear my data removes the transactions and trades.'],
  ['What is sent', 'Only one thing, and only when you press Live prices on the Portfolio page: the symbols of the stocks you hold, not how many. They go through the Knack server to Yahoo Finance.'],
  ['Accounts and tracking', 'There are no accounts, no analytics and no tracking scripts. If the owner has set a PIN, a cookie remembers that it was entered.'],
];

export default function PrivacyPage() {
  return (
    <main className="max-w-2xl mx-auto px-6 py-12 space-y-6">
      <Link href="/" className="text-sm" style={{ color: 'var(--indigo)' }}>← Knack</Link>
      <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Privacy</h1>
      {SECTIONS.map(([title, text]) => (
        <section key={title} className="card p-5">
          <h2 className="text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>{title}</h2>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{text}</p>
        </section>
      ))}
    </main>
  );
}

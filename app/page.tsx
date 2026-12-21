import type { CSSProperties } from 'react';
import { Bricolage_Grotesque } from 'next/font/google';
import Link from 'next/link';
import { DemoLink } from './demo-link';
import styles from './landing.module.css';
import { getDemoDataSet } from '@/lib/demo-data';
import { DEMO_ONLY } from '@/lib/demo-only';
import {
  b1LifestyleInflation, b2Subscriptions, b3DispositionEffect, b4Overtrading, b5PanicClustering,
} from '@/lib/engine/detectors';
import { matchLots } from '@/lib/engine/lots';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const INR = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

// Everything on this page is calculated from the demo, so it can't drift from what the app shows.
const { transactions, trades, indexMoves } = getDemoDataSet();
const sales = matchLots(trades).closed.sort((a, b) => a.holdDays - b.holdDays);
// The chart's last day
const longest = Math.max(...sales.map((s) => s.holdDays));
const inflation = b1LifestyleInflation(transactions);
const subscriptions = b2Subscriptions(transactions);
const holding = b3DispositionEffect(trades);
const costs = b4Overtrading(trades);
const panic = b5PanicClustering(trades, indexMoves);

const HABITS = [
  ['Lifestyle inflation', 'Spending on dining, shopping and travel creeping up month after month.',
    `${INR(inflation.baseMonthlyDiscretionary)} a month became ${INR(inflation.latestMonthlyDiscretionary)} in ${inflation.windowMonths} months`],
  ['The disposition effect', 'Selling winners early and holding on to losers.',
    `Losers were held ${Math.round(holding.dispositionGapDays)} days longer`],
  ['Panic selling', 'Sales that cluster around sharp market drops.',
    `${panic.totalPanicSells} sales within two days of a 2% fall`],
  ['Quiet subscriptions', 'Small charges that repeat every month.',
    `${INR(subscriptions.monthlyTotal)} a month across ${subscriptions.subscriptions.length} services`],
  ['The cost of trading', 'Brokerage and transaction tax, added up.',
    `About ${INR(costs.totalTradingCost)} over ${costs.totalTrades} trades`],
];

const DATA = [
  ['Your bank statements and tradebooks', 'Read in your browser and then forgotten. They are not uploaded.'],
  ['Your transactions, trades and goals', 'Saved in this browser only, until you clear them.'],
  ['The stock symbols you hold', 'Sent to look up live prices, only after you agree to a notice that says so.'],
  ['Your name, email or account', 'Knack has no sign-up and never asks.'],
];

export default function LandingPage() {
  return (
    <div className={`${display.variable} ${styles.page}`}>
      <header className={styles.nav}>
        <span className={styles.wordmark}>Knack</span>
        <nav aria-label="Main">
          <a href="#privacy">Privacy</a>
          <a href="#habits">Habits</a>
          <a href="https://github.com/JDKAL04/knack">Source code</a>
        </nav>
      </header>

      <main>
        <section className={styles.hero}>
          <h1>See your money habits without showing anyone your bank statement</h1>
          <p>
            Knack is behavioural finance analytics for bank statements and stock trades. It works inside your browser,
            so the files stay on your device.
          </p>
          <div className={styles.actions}>
            <DemoLink className={styles.primary}>Try the demo</DemoLink>
            {!DEMO_ONLY && <Link className={styles.secondary} href="/connect">Use my own files</Link>}
          </div>
        </section>

        {/* Scrolling moves the days forward. Without support for that, or with reduced motion, it shows the last day. */}
        <section className={styles.stage} aria-labelledby="held" style={{ '--last': longest } as CSSProperties}>
          <div className={styles.pin}>
            <div className={styles.stageHead}>
              <h2 id="held">How long an investor held six shares</h2>
              <p className={styles.day} aria-hidden="true">Day </p>
            </div>
            <ol>
              {sales.map((sale) => (
                <li
                  key={sale.symbol}
                  className={sale.pnl > 0 ? styles.win : styles.loss}
                  style={{ '--held': sale.holdDays } as CSSProperties}
                >
                  <span>{sale.symbol}</span>
                  <span className={styles.track}>
                    <span className={styles.bar} />
                    <span className={styles.sold}>
                      sold on day {sale.holdDays}, {sale.pnl > 0 ? 'profit' : 'loss'} of {INR(Math.abs(sale.pnl))}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <p>
              The three that made money were gone by day {Math.max(...sales.filter((s) => s.pnl > 0).map((s) => s.holdDays))}.
              The three that lost money stayed for about {Math.round(holding.avgLoserHoldDays / 30)} months. Behavioural
              finance calls this the disposition effect. These trades belong to the demo&apos;s fictional investor.
            </p>
          </div>
        </section>

        <section id="privacy" className={styles.privacy}>
          <div>
            <h2>No data shared, and here is how to check</h2>
            <p>
              The code that opens your statement, sorts the transactions and looks for habits runs on your device. Knack
              has no database and no accounts, so there is nowhere for your statement to go.
            </p>
            <ul>
              <li>Open your browser&apos;s Network tab, add a file, and watch: nothing from it is sent.</li>
              <li>The site carries a security rule that stops the page from contacting any other website.</li>
              <li>All the code is <a href="https://github.com/JDKAL04/knack">public</a>, and it runs on your own computer too.</li>
            </ul>
          </div>
          <dl>
            {DATA.map(([what, where]) => (
              <div key={what}><dt>{what}</dt><dd>{where}</dd></div>
            ))}
          </dl>
        </section>

        <section id="habits" className={styles.habits}>
          <h2>Five habits, measured from your own numbers</h2>
          <p>Behavioural finance studies the patterns people repeat with money. These are the ones Knack looks for, with what it found in the demo.</p>
          <ul>
            {HABITS.map(([name, meaning, found]) => (
              <li key={name}>
                <h3>{name}</h3>
                <p>{meaning}</p>
                <p className={styles.found}>{found}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.close}>
          <h2>What Knack leaves to you</h2>
          <p>
            Deciding what to do. Knack shows a habit and the figures behind it, and stops there.
          </p>
          <p>
            It reads PDF statements from HDFC, ICICI, SBI, Axis and Kotak, and tradebooks from Zerodha, Angel One, Upstox, Groww, ICICI Direct and
            HDFC Securities.
          </p>
          <DemoLink className={styles.primary}>Try the demo</DemoLink>
        </section>
      </main>

      <footer className={styles.footer}>
        <p>Knack gives no investment advice and is not registered with SEBI as an investment adviser.</p>
        <Link href="/privacy">Privacy details</Link>
      </footer>
    </div>
  );
}

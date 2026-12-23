import type { CSSProperties } from 'react';
import { Bricolage_Grotesque } from 'next/font/google';
import Image from 'next/image';
import Link from 'next/link';
import { DemoLink } from './demo-link';
import styles from './landing.module.css';
import dashboard from '../docs/dashboard.png';
import { getDemoDataSet } from '@/lib/demo-data';
import { DEMO_ONLY } from '@/lib/demo-only';
import {
  b1LifestyleInflation, b2Subscriptions, b3DispositionEffect, b4Overtrading, b5PanicClustering,
} from '@/lib/engine/detectors';
import { matchLots } from '@/lib/engine/lots';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const INR = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const REPO = 'https://github.com/JDKAL04/knack';

// Every figure is calculated from the demo, so the page can't drift from what the app shows.
const { transactions, trades, indexMoves } = getDemoDataSet();
const inflation = b1LifestyleInflation(transactions);
const { subscriptions, monthlyTotal } = b2Subscriptions(transactions);
const holding = b3DispositionEffect(trades);
const costs = b4Overtrading(trades);
const panic = b5PanicClustering(trades, indexMoves);
const sales = matchLots(trades).closed.sort((a, b) => a.holdDays - b.holdDays);
const longest = Math.max(...sales.map((s) => s.holdDays));

const shown = new Set(subscriptions.map((s) => s.description));
const statement = transactions
  .filter((t) => /^2026-0[45]-(08|09|10)$/.test(t.date))
  .sort((a, b) => a.date.localeCompare(b.date));

const HABITS = [
  ['Lifestyle inflation', `${INR(inflation.baseMonthlyDiscretionary)} to ${INR(inflation.latestMonthlyDiscretionary)}`,
    `Monthly spending on dining, shopping and travel over ${inflation.windowMonths} months.`],
  ['Subscriptions', `${INR(monthlyTotal)} a month`, `Charged by ${subscriptions.length} services, every month.`],
  ['Panic selling', `${panic.totalPanicSells} sales`, 'Made within two days of the Nifty 50 falling more than 2%.'],
  ['Trading costs', INR(costs.totalTradingCost), `Brokerage and transaction tax on ${costs.totalTrades} trades.`],
];

export default function LandingPage() {
  return (
    <div className={`${display.variable} ${styles.page}`}>
      <div className={styles.hero}>
        <header className={styles.nav}>
          <span>Behavioural finance analytics</span>
          <nav aria-label="Main">
            <a href="#privacy">Privacy</a>
            <a href="#habits">Habits</a>
            <a href={REPO}>Code</a>
          </nav>
        </header>
        <div className={styles.name}><h1>Knack</h1></div>
        <div className={styles.pitch}>
          <p>See your money habits without showing anyone your bank statement.</p>
          <div className={styles.actions}>
            <DemoLink className={styles.primary}>Try the demo</DemoLink>
            {!DEMO_ONLY && <Link className={styles.secondary} href="/connect">Use my own files</Link>}
          </div>
        </div>
      </div>

      <main>
        <section className={styles.repeats}>
          <figure aria-label={`A bank statement with every line blacked out except ${[...shown].join(', ')}`}>
            <table aria-hidden="true">
              <tbody>
                {statement.map((t) => {
                  const hidden = !shown.has(t.description);
                  return (
                    <tr key={t.id} className={hidden ? styles.hidden : styles.visible}>
                      <td>{new Date(t.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' })}</td>
                      <td><span style={{ '--length': `${Math.min(t.description.length, 22)}ch` } as CSSProperties}>{hidden ? '' : t.description}</span></td>
                      <td><span style={{ '--length': `${INR(-t.amount).length}ch` } as CSSProperties}>{hidden ? '' : INR(-t.amount)}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </figure>
          <div>
            <h2>Knack looks for what repeats</h2>
            <p>
              This is two months from the demo&apos;s statement. Between the groceries and the electricity bill, the same
              three subscriptions come back: {INR(monthlyTotal)} every month.
            </p>
            <p>Knack finds lines like these on your device. The rest stays between you and your bank.</p>
          </div>
        </section>

        <section id="habits" className={styles.habits}>
          <h2>Five habits, with the numbers behind them</h2>
          <p>These readings come from the demo, a fictional investor called Arjun.</p>

          <figure className={styles.held}>
            <figcaption>
              <h3>Holding on to losses</h3>
              <p>
                Arjun sold three shares at a profit within {Math.max(...sales.filter((s) => s.pnl > 0).map((s) => s.holdDays))} days.
                The three sold at a loss were kept about {Math.round(holding.avgLoserHoldDays / 30)} months. Behavioural
                finance calls it the disposition effect.
              </p>
            </figcaption>
            <ol>
              {sales.map((sale) => (
                <li key={sale.symbol} className={sale.pnl > 0 ? styles.win : styles.loss}>
                  <span>{sale.symbol}</span>
                  <span className={styles.track}>
                    <span className={styles.bar} style={{ '--share': sale.holdDays / longest } as CSSProperties} />
                    <span>{sale.holdDays} days, {sale.pnl > 0 ? 'profit' : 'loss'}</span>
                  </span>
                </li>
              ))}
            </ol>
          </figure>

          <dl className={styles.others}>
            {HABITS.map(([name, figure, meaning]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd className={styles.figure}>{figure}</dd>
                <dd>{meaning}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={styles.shot}>
          <Image src={dashboard} alt="Knack's dashboard with the demo's income, spending, habits and subscriptions" sizes="(max-width: 1400px) 92vw, 1300px" />
        </section>

        <section id="privacy" className={styles.privacy}>
          <h2>No data shared</h2>
          <p className={styles.lead}>
            Your files are opened, sorted and read inside your browser. Knack has no database and no sign-up, so there is
            nowhere for a statement to be sent.
          </p>
          <div className={styles.checks}>
            <div>
              <h3>Watch it happen</h3>
              <p>Open the Network tab in your browser&apos;s developer tools and add a file. Nothing from the file goes out.</p>
            </div>
            <div>
              <h3>Read the rule</h3>
              <p>The site tells your browser to block its pages from contacting any other website.</p>
            </div>
            <div>
              <h3>Read the code</h3>
              <p>All of it is <a href={REPO}>on GitHub</a>. You can also run Knack on your own computer.</p>
            </div>
          </div>
          <p className={styles.exception}>
            <strong>One exception, and it asks first.</strong> Looking up live share prices sends the symbols of the stocks
            you hold, such as TCS, to Yahoo Finance. It never sends how many you own.
          </p>
        </section>

        <section className={styles.files}>
          <h2>Bring a statement or a tradebook</h2>
          <p>PDF statements from HDFC, ICICI, SBI, Axis and Kotak. Tradebooks from Zerodha, Angel One, Upstox, Groww, ICICI Direct and HDFC Securities, for shares only.</p>
          <DemoLink className={styles.primary}>Try the demo</DemoLink>
        </section>
      </main>

      <footer className={styles.footer}>
        <p>Knack shows habits and gives no advice. It is not registered with SEBI as an investment adviser.</p>
        <Link href="/privacy">Privacy details</Link>
        <p>Open source under the <a href={`${REPO}/blob/main/LICENSE`}>MIT licence</a>. <a href={REPO}>Source code on GitHub</a>.</p>
      </footer>
    </div>
  );
}

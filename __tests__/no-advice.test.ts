import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getDemoDataSet } from '../lib/demo-data';
import {
  b1LifestyleInflation, b2Subscriptions, b3DispositionEffect, b4Overtrading, b5PanicClustering, b6CrossDomain,
} from '../lib/engine/detectors';

// Knack describes habits and never tells anyone what to do. These tests keep it that way.
const ADVICE = [
  /\byou (should|must|ought to|need to|could|might want to)\b/i,
  /\bshould (buy|sell|hold|invest|switch|exit|avoid|cancel|reduce|rebalance)\b/i,
  /\b(we|i) (recommend|suggest|advise)\b/i,
  /\b(recommended|suggestions?|actionable)\b/i,
  /\bconsider (buying|selling|switching|exiting|cutting|cancelling|reducing)\b/i,
  /\b(better off|time to (buy|sell|exit)|get out of|move your money)\b/i,
  /\b(cancel|sell|buy|trim|harvest|rebalance|redeploy|review|reduce|cap) (it|them|these|this|your|any|all|~?\d+)\b/i,
  /\bdo you still (use|need)\b/i,
];
const findAdvice = (text: string) => ADVICE.map((p) => text.match(p)?.[0]).filter(Boolean);

test('the check catches advice and allows descriptions', () => {
  for (const text of [
    'You should sell this position.', 'We recommend selling.', 'Consider cutting dining.', 'Sell all 30 shares.',
    'Do you still use them all?', '3 actionable suggestions', 'Cancel any you do not use', 'Trim ~20 shares',
  ]) expect([text, findAdvice(text)]).not.toEqual([text, []]);
  for (const text of [
    'Losers were held 45 days longer than winners.', '₹1,567/month across 3 subscriptions that are still being charged.',
    'It gives no investment advice or recommendations.',
  ]) expect([text, findAdvice(text)]).toEqual([text, []]);
});

test('no page or finding contains advice', () => {
  const files = ['app', 'lib'].flatMap((dir) =>
    readdirSync(join(__dirname, '..', dir), { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.tsx?$/.test(f)).map((f) => join(dir, f)));
  expect(files.length).toBeGreaterThan(20);
  const found = files.flatMap((f) => readFileSync(join(__dirname, '..', f), 'utf8').split('\n')
    .filter((line) => !/^\s*(\/\/|\*|\{\/\*)/.test(line)) // comments aren't shown to anyone
    .flatMap((line) => findAdvice(line).map((match) => `${f}: ${match}`)));
  expect(found).toEqual([]);
});

test('the summary written for the demo contains no advice', () => {
  const { transactions, trades, indexMoves } = getDemoDataSet();
  const summary = b6CrossDomain(
    b1LifestyleInflation(transactions), b2Subscriptions(transactions), b3DispositionEffect(trades),
    b4Overtrading(trades), b5PanicClustering(trades, indexMoves),
  );
  expect(summary.spendingFlags.length + summary.investingFlags.length).toBeGreaterThan(0);
  expect(findAdvice(JSON.stringify(summary))).toEqual([]);
});

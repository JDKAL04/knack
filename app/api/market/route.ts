import { NextResponse } from 'next/server';
import { DEMO_ONLY } from '@/lib/demo-only';

// Simple in-process cache (survives across requests within the same deployment instance)
const priceCache = new Map<string, { price: number; fetchedAt: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export async function POST(request: Request) {
  if (DEMO_ONLY) return NextResponse.json({ error: 'Not available in the demo' }, { status: 403 });

  const body = (await request.json()) as { symbols?: string[] };
  // Checked because these go into a web address, and capped so one request can't start thousands.
  const symbols = (Array.isArray(body.symbols) ? body.symbols : [])
    .filter((s): s is string => typeof s === 'string' && /^[A-Z0-9&.-]{1,25}$/i.test(s))
    .slice(0, 100);

  if (!symbols.length) {
    return NextResponse.json({ prices: {}, fetchedAt: new Date().toISOString() });
  }

  const now = Date.now();
  const prices: Record<string, number> = {};
  const stale: string[] = [];

  for (const sym of symbols) {
    const cached = priceCache.get(sym);
    if (cached && now - cached.fetchedAt < CACHE_TTL_MS) {
      prices[sym] = cached.price;
    } else {
      stale.push(sym);
    }
  }

  await Promise.all(stale.map(async (symbol) => {
    // NSE unless the symbol already names an exchange
    const yahooSymbol = symbol.includes('.') ? symbol : `${symbol}.NS`;
    try {
      const res = await fetch(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?range=1d&interval=1d`,
        { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' }, signal: AbortSignal.timeout(8000) }
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        chart?: { result?: Array<{ meta?: { regularMarketPrice?: number; currency?: string } }> };
      };
      const meta = data.chart?.result?.[0]?.meta;
      if (meta?.regularMarketPrice && meta.currency === 'INR') {
        prices[symbol] = meta.regularMarketPrice;
        priceCache.set(symbol, { price: meta.regularMarketPrice, fetchedAt: now });
      }
    } catch {
      // No price for this symbol; the page tells the user which ones are missing
    }
  }));

  return NextResponse.json({ prices, fetchedAt: new Date().toISOString() });
}

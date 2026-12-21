# Knack

[![tests](https://github.com/JDKAL04/knack/actions/workflows/tests.yml/badge.svg)](https://github.com/JDKAL04/knack/actions/workflows/tests.yml)

**Private behavioural finance analytics.** Knack reads your bank statements and stock trades and shows the habits in them. It all happens in your browser, so your files never leave your device.

It describes habits and gives no advice: nothing in Knack tells you what to buy, sell or cancel.

**[Try it live](https://knack-swart.vercel.app)**

![Dashboard with the demo's made-up data](docs/dashboard.png)

## What it finds

| Habit | How it is worked out |
|---|---|
| Lifestyle inflation | The trend in monthly spending on dining, shopping, travel and similar |
| Active subscriptions | Similar-sized charges about a month apart that are still being taken |
| Disposition effect | How long losing shares were held compared with winning ones |
| Trading costs | Brokerage plus 0.1% securities transaction tax |
| Panic selling | Sales within two days of the Nifty 50 falling more than 2% (demo only, see Limits) |

It also shows your portfolio, lets you compare your data with your own targets, and has a "What If" calculator.

| | |
|---|---|
| **Habits** ![Insights](docs/insights.png) | **Portfolio** ![Portfolio](docs/portfolio.png) |

## Run it

You need [Node.js](https://nodejs.org/) 22 or newer.

```
git clone https://github.com/JDKAL04/knack.git
cd knack
npm install
npm run build
npm start
```

Open http://localhost:3000 and press **Try the demo**, or **Use my data** to upload your own files:

- **Bank statements (PDF):** HDFC, ICICI, SBI, Axis, Kotak. Scanned statements can't be read.
- **Tradebooks (CSV or Excel):** Zerodha, Angel One, Upstox, Groww, ICICI Direct, HDFC Securities.

You can add several files; overlapping ones are not counted twice.

## How it works

- **Statements are read by position.** A PDF stores text in any order, so Knack rebuilds each row from where the text sits on the page.
- **The balance decides money in or out.** Each amount is checked against the change in the running balance. Rows that don't add up and can't be placed any other way are listed for you instead of guessed.
- **Sales are matched to the oldest shares first,** so partial sales work and what is left becomes your holdings.
- **Checks that can't run say so.** With too little data, a habit shows "Not checked", not "Clear".
- **A test keeps advice out.** It scans every page for wording that tells people what to do.

Built with Next.js, TypeScript, Recharts, pdf.js and IndexedDB.

## Privacy

Files are read in your browser and never uploaded. The transactions and trades are saved in that browser until you clear them in Settings. One feature sends something: **Live prices** looks up the symbols of the stocks you hold (not how many) on Yahoo Finance. It is off until you agree to a notice that says so.

The site also sends a security rule (`connect-src 'self'`) that stops its pages from contacting any other website.

## Options

Copy `.env.example` to `.env` to set a PIN for the upload page, or to build a demo-only version for a public website.

## Tests

```
npm test
```

## Limits

- Panic selling needs daily Nifty 50 prices, which Knack doesn't have, so it is not checked for your own trades.
- Holdings leave out shares bought before your tradebook starts, bonus issues and splits.
- Brokerage is estimated when the file doesn't list it, and transaction tax assumes delivery trades.
- Live prices use an unofficial Yahoo address that may stop working.

## Licence

[MIT](LICENSE). Knack is not registered with SEBI as an investment adviser, and nothing in it is investment advice.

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

## Install it on your computer

Works on Windows, macOS and Linux. No account, database or API key is needed.

1. Install [Node.js](https://nodejs.org/) 22 or newer. `node -v` in a terminal shows your version.
2. Get the code. With [Git](https://git-scm.com/):

   ```
   git clone https://github.com/JDKAL04/knack.git
   cd knack
   ```

   Without Git, press **Code**, then **Download ZIP** at the top of this page. Unzip it and open a terminal in that folder.
3. Install and build it. This is needed once:

   ```
   npm install
   npm run build
   ```

4. Start it:

   ```
   npm start
   ```

5. Open http://localhost:3000. Press `Ctrl+C` in the terminal to stop Knack, and run `npm start` to use it again.

If port 3000 is taken, use `npm start -- -p 3001` and open http://localhost:3001. Each address keeps its own data, so stay with the same one.

To update, run `git pull`, then `npm install` and `npm run build` again. To remove Knack, clear your data in its Settings and delete the folder.

## Use it

Press **Try the demo**, or **Use my own files** to upload yours:

- **Bank statements (PDF):** HDFC, ICICI, SBI, Axis, Kotak. Scanned statements can't be read.
- **Tradebooks (CSV or Excel):** Zerodha, Angel One, Upstox, Groww, ICICI Direct, HDFC Securities. Shares only: futures and options are left out.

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

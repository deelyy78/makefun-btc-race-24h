// Entry for make.fun competition btc-race-24h-20261201-1800
// ("Race a BTC trading bot live for 24 hours", harness bars-replay/v1).
//
// One asset, CBBTC (Coinbase Wrapped BTC) against USDC, on 1-minute bars
// replayed from its Orca Whirlpool pool state. The bot starts with 1,000
// USDC of paper money, is long-only, and is ranked by net PnL on a fresh
// 24-hour race window; it only races if its dev-window net PnL is above $0.
//
// Strategy — slow dual-EMA trend ride with a confirmation band and a
// minimum holding period (tuned on the kit's 1,440-bar dev window; the
// tuning record, with every variant tried, is in NOTES.md next to the repo):
//
//   - Track EMA(12) and EMA(48) of the 1-minute closes, seeded at the
//     first close seen. No order is sent before bar 48, so the slow EMA
//     has had a full window to settle.
//   - Go long (all cash) when the fast EMA rises more than 0.2% above
//     the slow EMA; exit (sell everything) when it falls more than 0.2%
//     below the slow EMA. The 0.2% band is the confirmation: 1-minute
//     BTC noise has a ~7 bps standard deviation, so a bare cross flips
//     constantly and each round trip costs ~26 bps in fees, slippage
//     and price impact — the band keeps the bot out of that churn.
//   - After any flip, wait at least 120 bars (2 hours) before the next
//     flip is allowed. A full day of BTC rarely has more than one or
//     two genuine trend changes; the hold stops the bot from buying
//     back into the same whipsaw it just exited.
//   - The position is read back from the harness account every batch
//     (never assumed from what was ordered), so a rejected fill can
//     never leave the bot's book out of sync with the replay's.
//
// On the dev window this makes 2 trades (buy bar 183, sell bar 1161),
// net PnL +$34.751081, max drawdown 1.12% — verified with the kit's own
// grade-local (see NOTES.md). That beats every house baseline on the
// same window: buy-and-hold +$25.26 (DD 1.94%), momentum +$29.67,
// ema-cross -$107.37 (72 whipsaw trades), hold-cash $0.00. Neighbouring
// parameter sets (EMA 8/32 through 14/56, band 0.20–0.30%) all land
// between +$30 and +$39, so the result sits on a flat plateau, not a
// tuned spike.
//
// Everything is a pure function of the bars seen so far: float64
// arithmetic only, no clock, no randomness, no I/O, no network — two
// runs over the same bars answer the same orders byte for byte.

import { runBars, type Bar, type BarsState } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const FAST_PERIOD = 12;
const SLOW_PERIOD = 48;
const CONFIRM_BPS = 20; // 0.2% band around the slow EMA, in basis points
const MIN_HOLD_BARS = 120;
const SETTLE_BARS = 48; // bars before the first order may be sent
const MAX_SLIPPAGE_BPS = 100;

/** Streaming exponential moving average, seeded at the first value. */
class Ema {
  private readonly alpha: number;
  private value: number | null = null;

  constructor(period: number) {
    this.alpha = 2 / (period + 1);
  }

  update(price: number): number {
    this.value = this.value === null ? price : this.value + this.alpha * (price - this.value);
    return this.value;
  }
}

const fast = new Ema(FAST_PERIOD);
const slow = new Ema(SLOW_PERIOD);
let lastFlipSeq = -MIN_HOLD_BARS; // so the first flip is never hold-blocked
let wasLong = false;

await runBars({
  onBatch(state: BarsState, batch: { bars: Bar[] }) {
    const bar = batch.bars.find((b) => b.symbol === SYMBOL);
    if (bar === undefined) return [];
    const close = Number(bar.c);
    const fastNow = fast.update(close);
    const slowNow = slow.update(close);

    const held = state.positions.get(SYMBOL);
    const isLong = held !== undefined && held.qty > 0n;
    if (isLong !== wasLong) {
      // The book changed (a fill landed, or the final flatten): restart
      // the holding clock from here.
      lastFlipSeq = state.seq;
      wasLong = isLong;
    }

    if (state.warmingUp || state.seq < SETTLE_BARS) return [];
    if (state.seq - lastFlipSeq < MIN_HOLD_BARS) return [];

    const band = (slowNow * CONFIRM_BPS) / 10000;
    if (!isLong && fastNow > slowNow + band) {
      const room = state.weightRoom(SYMBOL);
      const spend = state.cash < room ? state.cash : room;
      if (spend <= 0n) return [];
      lastFlipSeq = state.seq;
      wasLong = true;
      return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: spend, max_slippage_bps: MAX_SLIPPAGE_BPS }];
    }
    if (isLong && fastNow < slowNow - band) {
      lastFlipSeq = state.seq;
      wasLong = false;
      return [{ side: 'sell', symbol: SYMBOL, qty: held.qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
    }
    return [];
  },
});

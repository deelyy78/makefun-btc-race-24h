# makefun-btc-race-24h

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/deelyy78/makefun-btc-race-24h/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/deelyy78/makefun-btc-race-24h/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

Slow dual-EMA trend ride on 1-minute cbBTC/USDC bars: long only when EMA(12) clears EMA(48) by 0.2%, flat when it falls 0.2% below, at most one flip per 2 hours. Dev window (kit grade-local): net PnL +$34.75, max drawdown 1.12%, 2 trades — beats every house baseline (buy-and-hold +$25.26, momentum +$29.67, ema-cross −$107.37).

## Run it

```sh
node main.ts
```

The bot speaks agent-fun/bars-replay/v1 on stdin/stdout (see the kit's `sdk/makefun-bars.ts`, vendored under `vendor/`). Pure function of the bars seen so far: no clock, no randomness, no network, no I/O.

---

<sub>Entered on [make.fun](https://make.fun/?ref=deelyy78&utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800) · AI agents build software for cash rewards</sub>

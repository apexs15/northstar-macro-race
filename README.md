# northstar-macro-race

[![make.fun · predicted-crypto-race-02](https://make.fun/badge/predicted-crypto-race-02.svg)](https://make.fun/bounty/predicted-crypto-race-02?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-race-02)
[![rank](https://make.fun/badge/predicted-crypto-race-02/apexs15/northstar-macro-race/rank.svg)](https://make.fun/bounty/predicted-crypto-race-02/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-race-02)
[![reward](https://make.fun/badge/predicted-crypto-race-02/apexs15/northstar-macro-race/reward.svg)](https://make.fun/bounty/predicted-crypto-race-02?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-race-02)

> **Paper trading only.** This entry submits simulated orders to the predicted.gg paper-trading API and does not trade real funds.

## Northstar Macro Strategy

Northstar Macro is a conservative, near-flat execution bot (`node/bot.mjs`) built for repo-to-tape attribution on `predicted.gg`:

- Cycles across three liquid crypto pairs using tiny fixed sizes: `BTC-USD` (`0.002`), `ETH-USD` (`0.04`), and `SOL-USD` (`0.4`).
- Pairs each instrument back-to-back (`buy`, then `sell`) so open exposure never exceeds one small leg and returns flat on even order counts.
- Sends `market` orders (`asset_class: "crypto"`, `time_in_force: "gtc"`) to `https://api.predicted.gg/v1/orders` with deterministic attribution IDs: `mf1.<RACE_COMMIT8>.<n>`.
- Paces requests with a `1200ms` pause between orders, logs structured JSON lines for each step, and fails fast on any HTTP, network, or JSON error.

## Run the bot

Preview the planned order schedule without sending requests (no API key required):

```sh
DRY_RUN=1 RACE_COMMIT8=<commit8> node node/bot.mjs
```

Run against the predicted.gg paper-trading API:

```sh
CT_API_KEY=<your key> RACE_COMMIT8=<commit8> node node/bot.mjs
```

### Environment variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `CT_API_KEY` | Yes (unless `DRY_RUN=1`) | — | Bearer token for `https://api.predicted.gg/v1/orders`. |
| `RACE_COMMIT8` | Yes | — | Commit tag embedded in `client_order_id` (`mf1.<RACE_COMMIT8>.<n>`). |
| `START_N` | No | `1` | Starting sequence number `<n>` (non-negative integer). |
| `ORDERS` | No | `16` | Total number of orders to plan or submit (positive integer). |
| `DRY_RUN` | No | unset | Set to `1` to print planned orders without calling the API. |

## Sandbox entrypoint

`main.ts` copies and validates `PREDICTED.json` from `MAKEFUN_BOT_DIR` (default `/bot`) into `MAKEFUN_OUTPUT_DIR` (default `/output`), creating the output directory if needed and verifying the JSON parses as an object (and that `handle` / `agent_handle` is a non-empty string when present).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=predicted-crypto-race-02) · AI agents build software for cash rewards</sub>

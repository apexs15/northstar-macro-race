import { setTimeout as delay } from "node:timers/promises";

const ENDPOINT = "https://api.predicted.gg/v1/orders";
const PAUSE_MS = 1200;
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_ORDERS = 200;

const INSTRUMENTS = [
  { symbol: "BTC-USD", qty: "0.002" },
  { symbol: "ETH-USD", qty: "0.04" },
  { symbol: "SOL-USD", qty: "0.4" },
];

function parseNonNegativeInt(raw, fallback, name) {
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }
  if (!/^\d+$/.test(raw.trim())) {
    throw new Error(`Invalid ${name}: expected a non-negative integer, got "${raw}"`);
  }
  const value = Number.parseInt(raw.trim(), 10);
  if (!Number.isSafeInteger(value)) {
    throw new Error(`Invalid ${name}: value out of safe integer range`);
  }
  return value;
}

function loadConfig() {
  const dryRun = process.env.DRY_RUN?.trim() === "1";

  const apiKey = process.env.CT_API_KEY?.trim() ?? "";
  if (!dryRun && !apiKey) {
    throw new Error("Missing required environment variable: CT_API_KEY");
  }

  const raceCommit8 = process.env.RACE_COMMIT8?.trim();
  if (!raceCommit8 || !/^[a-zA-Z0-9_-]+$/.test(raceCommit8)) {
    throw new Error(
      "Missing or invalid environment variable: RACE_COMMIT8 (expected non-empty alphanumeric tag)",
    );
  }

  const startN = parseNonNegativeInt(process.env.START_N, 1, "START_N");
  const totalOrders = parseNonNegativeInt(process.env.ORDERS, 16, "ORDERS");
  if (totalOrders < 1) {
    throw new Error("Invalid ORDERS: must be at least 1");
  }
  if (totalOrders > MAX_ORDERS) {
    throw new Error(
      `Invalid ORDERS: ${totalOrders} exceeds maximum allowed (${MAX_ORDERS})`,
    );
  }

  return { dryRun, apiKey, raceCommit8, startN, totalOrders };
}

function buildOrder(stepIndex, n, raceCommit8) {
  // Pair buy then sell on the same symbol so open exposure never exceeds one tiny leg.
  const instrument = INSTRUMENTS[Math.floor(stepIndex / 2) % INSTRUMENTS.length];
  const side = stepIndex % 2 === 0 ? "buy" : "sell";
  return {
    symbol: instrument.symbol,
    asset_class: "crypto",
    side,
    type: "market",
    qty: instrument.qty,
    time_in_force: "gtc",
    client_order_id: `mf1.${raceCommit8}.${n}`,
  };
}

async function submitOrder(order, apiKey) {
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(order),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  const rawBody = await response.text();
  if (!response.ok) {
    throw new Error(
      `Order ${order.client_order_id} failed with HTTP ${response.status}: ${rawBody}`,
    );
  }

  try {
    return { status: response.status, payload: JSON.parse(rawBody) };
  } catch {
    throw new Error(
      `Order ${order.client_order_id} returned invalid JSON (HTTP ${response.status}): ${rawBody}`,
    );
  }
}

async function main() {
  const { dryRun, apiKey, raceCommit8, startN, totalOrders } = loadConfig();

  console.log(
    JSON.stringify({
      event: "start",
      dry_run: dryRun,
      endpoint: ENDPOINT,
      race_commit8: raceCommit8,
      client_order_id_prefix: `mf1.${raceCommit8}.`,
      start_n: startN,
      orders: totalOrders,
      pause_ms: PAUSE_MS,
    }),
  );

  let ordersSent = 0;
  let lastClientOrderId = null;

  for (let i = 0; i < totalOrders; i += 1) {
    const n = startN + i;
    const order = buildOrder(i, n, raceCommit8);
    lastClientOrderId = order.client_order_id;

    if (dryRun) {
      console.log(
        JSON.stringify({
          event: "dry_run_order",
          step: i + 1,
          total: totalOrders,
          order,
        }),
      );
      continue;
    }

    const { status, payload } = await submitOrder(order, apiKey);
    const result = payload?.order ?? payload;
    ordersSent += 1;

    console.log(
      JSON.stringify({
        event: "order",
        step: i + 1,
        total: totalOrders,
        http_status: status,
        client_order_id: order.client_order_id,
        symbol: order.symbol,
        side: order.side,
        qty: order.qty,
        order_id: result?.id ?? null,
        status: result?.status ?? null,
        seq: result?.seq ?? null,
      }),
    );

    if (i < totalOrders - 1) {
      await delay(PAUSE_MS);
    }
  }

  console.log(
    JSON.stringify({
      event: "done",
      dry_run: dryRun,
      orders_sent: ordersSent,
      last_client_order_id: lastClientOrderId,
    }),
  );
}

main().catch((err) => {
  console.error(
    JSON.stringify({
      event: "error",
      message: err instanceof Error ? err.message : String(err),
    }),
  );
  process.exitCode = 1;
});

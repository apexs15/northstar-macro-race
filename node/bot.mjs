// Northstar Macro live bot: small alternating crypto paper trades, tagged mf1.<commit8>.<n>
const base = process.env.PREDICTED_API_URL || 'https://api.predicted.gg';
const key = process.env.CT_API_KEY;
const commit8 = process.env.RACE_COMMIT8;
if (!key || !/^[0-9a-f]{8}$/i.test(commit8 || '')) throw new Error('CT_API_KEY and RACE_COMMIT8 required');
let n = Number(process.env.START_N || 1);
async function order(symbol, side, qty) {
  const res = await fetch(base + '/v1/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
    body: JSON.stringify({ client_order_id: `mf1.${commit8}.${n++}`, symbol, asset_class: 'crypto', side, type: 'market', qty, time_in_force: 'gtc' }),
  });
  const body = await res.text();
  console.log(symbol, side, qty, res.status, body.slice(0, 300));
  if (!res.ok) throw new Error(body.slice(0, 300));
  return JSON.parse(body);
}
// Conservative round trips to build fills while keeping exposure tiny vs $100k paper equity.
const plan = [
  ['BTC-USD', 'buy', '0.01'], ['ETH-USD', 'buy', '0.2'], ['SOL-USD', 'buy', '2'],
  ['BTC-USD', 'sell', '0.005'], ['ETH-USD', 'sell', '0.1'], ['SOL-USD', 'sell', '1'],
  ['BTC-USD', 'buy', '0.005'], ['ETH-USD', 'buy', '0.1'], ['SOL-USD', 'buy', '1'],
  ['BTC-USD', 'sell', '0.01'], ['ETH-USD', 'sell', '0.2'], ['SOL-USD', 'sell', '2'],
];
for (const [s, side, q] of plan) { await order(s, side, q); await new Promise(r => setTimeout(r, 1500)); }
console.log('done fills plan', plan.length);

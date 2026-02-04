# EnergyGrid Data Aggregator Client

Fetches telemetry for 500 devices from the provided mock EnergyGrid API, while respecting:
- **Rate limit**: 1 request/sec (client enforces a safe interval)
- **Batch size**: max 10 serial numbers/request
- **Security**: `signature = MD5(urlPath + token + timestamp)`

## Prerequisites
- Node.js 18+

## Run
1) Start the mock server in a separate terminal:
```bash
cd mock-api
npm install
npm start
```

2) Run the client:
```bash
cd energygrid-client
npm install
npm start
```

Output report:
- `energygrid-client/out/report.json`

## Configuration
You can override defaults via env vars or flags.

### Environment variables
- `ENERGYGRID_BASE_URL` (default `http://localhost:3000`)
- `ENERGYGRID_TOKEN` (default `interview_token_123`)
- `ENERGYGRID_ENDPOINT_PATH` (default `/device/real/query`)
- `ENERGYGRID_MIN_INTERVAL_MS` (default `1050`)
- `ENERGYGRID_BATCH_SIZE` (default `10`)
- `ENERGYGRID_DEVICE_COUNT` (default `500`)

### Flags
- `--verbose` extra logs

## Approach (what matters)
- **Strict throttling**: a single scheduler guarantees requests start at least `minIntervalMs` apart.
- **Batching**: generates `SN-000..SN-499`, chunks into batches of 10 → 50 requests total.
- **Retries**: retries transient failures (429/5xx/network/timeout) with exponential backoff + jitter, still routed through the scheduler.
- **Aggregation**: produces a per-device map + summary metrics (online/offline counts, average power).

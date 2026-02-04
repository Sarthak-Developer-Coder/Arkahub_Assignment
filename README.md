# EnergyGrid Data Aggregator (Assignment Submission)

Client application to fetch real-time telemetry for **500 solar inverters** from a legacy EnergyGrid API, while respecting strict constraints:
- **Rate limit**: 1 request/second
- **Batch limit**: max 10 serial numbers per request
- **Security**: every request must include `timestamp` and `signature = MD5(urlPath + token + timestamp)`

This repository includes:
- `mock-api/`: provided mock EnergyGrid backend (simulates rate limit + signature check)
- `energygrid-client/`: production-quality client (batching + strict scheduler + retries + aggregation)

## Quick Start (recommended)

### Install everything
```bash
npm run install:all
```

### Run everything (recommended)
```bash
npm run start:all
```

This starts the mock API (if port 3000 is free), runs the client, and writes a report to `energygrid-client/out/report.json`.

## Manual Run (two terminals)

### Terminal 1: Start the mock server
```bash
cd mock-api
npm install
npm start
```

### Terminal 2: Run the client
```bash
cd energygrid-client
npm install
npm start
```

The client writes a JSON report to `energygrid-client/out/report.json`.

## Output
- Aggregated JSON report: `energygrid-client/out/report.json`

## Approach (how requirements are met)
- **Serial generation**: creates `SN-000` → `SN-499` (configurable count)
- **Batching**: chunks serials into batches of 10 → 50 total requests
- **Strict rate limiting**: a single scheduler enforces ≥ 1s between request starts (default `1050ms` safety margin)
- **Signature**: computes `MD5(endpointPath + token + timestamp)` and sends headers `timestamp`, `signature`
- **Error handling**: retries `429`, timeouts, transient network errors, and `5xx` with exponential backoff + jitter; fails fast on `400/401`

## Expected runtime
Approximately 50 requests × ~1.05s spacing ≈ ~55 seconds.

## Configuration
Environment variables (optional):
- `ENERGYGRID_BASE_URL` (default `http://localhost:3000`)
- `ENERGYGRID_TOKEN` (default `interview_token_123`)
- `ENERGYGRID_ENDPOINT_PATH` (default `/device/real/query`)
- `ENERGYGRID_MIN_INTERVAL_MS` (default `1050`)
- `ENERGYGRID_BATCH_SIZE` (default `10`, must be ≤ 10)
- `ENERGYGRID_DEVICE_COUNT` (default `500`)

## Troubleshooting
- **`npm start` in `mock-api` fails with exit code 1**: port 3000 is already in use (often because the server is already running). Stop the existing process or use `npm run start:all` (it detects port usage).
- **Windows / localhost quirks**: if you ever see connectivity issues, run the client with `ENERGYGRID_BASE_URL=http://127.0.0.1:3000`.

## Submission tips
- Don’t include `node_modules/` in your zip.
- Include this repo root with both `mock-api/` and `energygrid-client/`.

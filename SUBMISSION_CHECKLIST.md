# Submission Checklist (EnergyGrid Data Aggregator)

## Requirements mapping

### 1) Generate 500 dummy serial numbers
- Implemented in [energygrid-client/src/lib/serials.js](energygrid-client/src/lib/serials.js)
- Generates `SN-000` … `SN-499` (configurable via `ENERGYGRID_DEVICE_COUNT`).

### 2) Fetch data for all 500 devices
- Main orchestration loop in [energygrid-client/src/index.js](energygrid-client/src/index.js)
- Uses batching (10 SNs/request) → 50 requests.

### 3) Aggregate results into a single object/report
- Aggregation/report builder: [energygrid-client/src/lib/report.js](energygrid-client/src/lib/report.js)
- Output file: [energygrid-client/out/report.json](energygrid-client/out/report.json)

### 4) Optimize throughput while respecting 1 req/sec
- Strict scheduler: [energygrid-client/src/lib/rateLimiter.js](energygrid-client/src/lib/rateLimiter.js)
- Default spacing: `1050ms` (safety margin over mock server’s 950ms cutoff).

### 5) Security: Signature header
- Implemented in [energygrid-client/src/lib/energygridApi.js](energygrid-client/src/lib/energygridApi.js)
- Uses the mock server’s exact expectation: `MD5(endpointPath + token + timestamp)`.

### 6) Error handling and retries
- Retries (429/5xx/network/timeout): [energygrid-client/src/lib/retry.js](energygrid-client/src/lib/retry.js)
- Fail-fast only for fatal auth/validation errors (`400`, `401`).

## How to run (reviewer flow)
- Install: `npm run install:all`
- Run: `npm run start:all`

## What to include in zip
- Include source + READMEs.
- Exclude `node_modules/` (already ignored via `.gitignore`).

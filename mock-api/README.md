# EnergyGrid Mock API

This is the mock backend server for the EnergyGrid Data Aggregator coding assignment.

## Prerequisites
- Node.js (v14 or higher)
- npm

## Setup and Run

1. Navigate to the project directory:
   ```bash
   cd mock-api
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the server:
   ```bash
   npm start
   ```

4. Verify:
   You should see:
   ```
   ⚡ EnergyGrid Mock API running on port 3000
      Constraints: 1 req/sec, Max 10 items/batch
   ```

## API Details
- Base URL: `http://localhost:3000`
- Endpoint: `POST /device/real/query`
- Auth Token: `interview_token_123`

### Security Headers Required
Every request must include:
- `timestamp`: current time in milliseconds
- `signature`: `MD5( URL + Token + timestamp )`

### Constraints
- Rate limit: 1 req/sec
- Batch size: max 10 serial numbers per request

const path = require("path");
const { mkdir, writeFile } = require("fs/promises");

const { EnergyGridApi, ApiError } = require("./lib/energygridApi");
const { RateLimiter } = require("./lib/rateLimiter");
const { withRetries } = require("./lib/retry");
const { generateSerialNumbers, chunk } = require("./lib/serials");
const { buildReport } = require("./lib/report");

function parseArgs(argv) {
  const args = { verbose: false };
  for (const arg of argv.slice(2)) {
    if (arg === "--verbose") args.verbose = true;
  }
  return args;
}

function getEnvInt(name, fallback) {
  const raw = process.env[name];
  if (raw == null || raw === "") return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

async function main() {
  const args = parseArgs(process.argv);

  const baseUrl = process.env.ENERGYGRID_BASE_URL || "http://localhost:3000";
  const token = process.env.ENERGYGRID_TOKEN || "interview_token_123";
  const endpointPath = process.env.ENERGYGRID_ENDPOINT_PATH || "/device/real/query";

  const minIntervalMs = getEnvInt("ENERGYGRID_MIN_INTERVAL_MS", 1050);
  const batchSize = getEnvInt("ENERGYGRID_BATCH_SIZE", 10);
  const deviceCount = getEnvInt("ENERGYGRID_DEVICE_COUNT", 500);

  if (batchSize < 1 || batchSize > 10) {
    throw new Error(
      `Invalid batch size: ${batchSize}. Must be between 1 and 10.`,
    );
  }

  const serials = generateSerialNumbers(deviceCount);
  const batches = chunk(serials, batchSize);

  const limiter = new RateLimiter({ minIntervalMs });
  const api = new EnergyGridApi({ baseUrl, token, endpointPath });

  const startedAt = new Date();
  const perDevice = {}; // sn -> device record
  const errors = [];

  const totalBatches = batches.length;
  for (let i = 0; i < totalBatches; i++) {
    const batch = batches[i];
    const batchNumber = i + 1;

    const runAttempt = async () => {
      await limiter.wait();
      return api.queryDevices(batch);
    };

    try {
      const res = await withRetries(runAttempt, {
        retries: 5,
        baseDelayMs: 800,
        maxDelayMs: 10_000,
        shouldRetry: (err) => {
          if (err instanceof ApiError) {
            if (err.status === 429) return true;
            if (err.status >= 500) return true;
            return false; // 400/401/etc
          }
          return true; // network/timeout
        },
        onRetry: ({ attempt, delayMs, error }) => {
          if (!args.verbose) return;
          const message =
            error instanceof ApiError
              ? `HTTP ${error.status}`
              : error && error.message
                ? error.message
                : String(error);
          console.log(
            `[retry] batch ${batchNumber}/${totalBatches} attempt ${attempt} waiting ${delayMs}ms (${message})`,
          );
        },
      });

      for (const device of res.data) {
        perDevice[device.sn] = device;
      }

      if (args.verbose) {
        console.log(`[ok] batch ${batchNumber}/${totalBatches} (${batch.length})`);
      } else if (batchNumber % 5 === 0 || batchNumber === totalBatches) {
        console.log(`Progress: ${batchNumber}/${totalBatches} batches complete`);
      }
    } catch (err) {
      const formatted = err instanceof ApiError
        ? { type: "ApiError", status: err.status, body: err.body, message: err.message }
        : {
            type: err && err.name ? err.name : "Error",
            message: err && err.message ? err.message : String(err),
            code: err && err.code ? err.code : undefined,
            cause: err && err.cause ? String(err.cause) : undefined,
          };

      errors.push({ batchNumber, sn_list: batch, error: formatted });

      const fatal =
        err instanceof ApiError && (err.status === 400 || err.status === 401);

      console.error(
        `[failed] batch ${batchNumber}/${totalBatches}. ${fatal ? "Stopping (fatal)." : "Continuing."}`,
      );
      if (fatal) break;
    }
  }

  const finishedAt = new Date();
  const report = buildReport({
    startedAt,
    finishedAt,
    deviceCount,
    batchSize,
    minIntervalMs,
    baseUrl,
    endpointPath,
    perDevice,
    errors,
  });

  const outDir = path.join(__dirname, "..", "out");
  await mkdir(outDir, { recursive: true });

  const outPath = path.join(outDir, "report.json");
  await writeFile(outPath, JSON.stringify(report, null, 2), "utf8");

  console.log("\nDone.");
  console.log(`Devices fetched: ${report.summary.fetchedDevices}/${deviceCount}`);
  console.log(`Online: ${report.summary.online}  Offline: ${report.summary.offline}`);
  console.log(`Avg power (kW): ${report.summary.avgPowerKw}`);
  console.log(`Report: ${outPath}`);

  if (errors.length > 0) {
    process.exitCode = 2;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

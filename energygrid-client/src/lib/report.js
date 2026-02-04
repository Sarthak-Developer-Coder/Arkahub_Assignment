function parsePowerKw(powerStr) {
  // Expected like "3.12 kW" from mock API
  if (typeof powerStr !== "string") return null;
  const n = Number.parseFloat(powerStr);
  return Number.isFinite(n) ? n : null;
}

function round(num, digits) {
  const f = 10 ** digits;
  return Math.round(num * f) / f;
}

/**
 * @param {{
 *  startedAt: Date,
 *  finishedAt: Date,
 *  deviceCount:number,
 *  batchSize:number,
 *  minIntervalMs:number,
 *  baseUrl:string,
 *  endpointPath:string,
 *  perDevice: Record<string, any>,
 *  errors: any[]
 * }} input
 */
function buildReport(input) {
  const {
    startedAt,
    finishedAt,
    deviceCount,
    batchSize,
    minIntervalMs,
    baseUrl,
    endpointPath,
    perDevice,
    errors,
  } = input;

  const devices = Object.values(perDevice);

  let online = 0;
  let offline = 0;
  let powerSum = 0;
  let powerCount = 0;

  for (const d of devices) {
    if (d.status === "Online") online++;
    else if (d.status === "Offline") offline++;

    const kw = parsePowerKw(d.power);
    if (kw != null) {
      powerSum += kw;
      powerCount++;
    }
  }

  const avgPowerKw = powerCount > 0 ? round(powerSum / powerCount, 3) : null;

  return {
    meta: {
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      durationMs: finishedAt.getTime() - startedAt.getTime(),
      config: {
        deviceCount,
        batchSize,
        minIntervalMs,
        baseUrl,
        endpointPath,
      },
    },
    summary: {
      fetchedDevices: devices.length,
      missingDevices: deviceCount - devices.length,
      online,
      offline,
      avgPowerKw,
      errorCount: errors.length,
    },
    devicesBySn: perDevice,
    errors,
  };
}

module.exports = { buildReport };

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function jitter(ms) {
  const spread = Math.min(250, Math.max(50, Math.floor(ms * 0.2)));
  const extra = Math.floor(Math.random() * spread);
  return ms + extra;
}

/**
 * @template T
 * @param {() => Promise<T>} fn
 * @param {{
 *  retries:number,
 *  baseDelayMs:number,
 *  maxDelayMs:number,
 *  shouldRetry:(err:any)=>boolean,
 *  onRetry?:(info:{attempt:number, delayMs:number, error:any})=>void
 * }} opts
 */
async function withRetries(fn, opts) {
  const { retries, baseDelayMs, maxDelayMs, shouldRetry, onRetry } = opts;

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const canRetry = attempt < retries && shouldRetry(err);
      if (!canRetry) throw err;

      const backoff = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);
      const delayMs = jitter(backoff);
      if (onRetry) onRetry({ attempt: attempt + 1, delayMs, error: err });
      await sleep(delayMs);
    }
  }

  throw lastError;
}

module.exports = { withRetries };

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class RateLimiter {
  /**
   * Guarantees that scheduled operations start at least minIntervalMs apart.
   * @param {{minIntervalMs:number}} opts
   */
  constructor({ minIntervalMs }) {
    if (!Number.isFinite(minIntervalMs) || minIntervalMs < 0) {
      throw new Error(`minIntervalMs must be a non-negative number`);
    }

    this.minIntervalMs = minIntervalMs;
    this.nextAllowedTime = 0;
  }

  async wait() {
    const now = Date.now();
    const scheduledTime = Math.max(now, this.nextAllowedTime);
    this.nextAllowedTime = scheduledTime + this.minIntervalMs;

    const delay = scheduledTime - now;
    if (delay > 0) await sleep(delay);
  }
}

module.exports = { RateLimiter };

const crypto = require("crypto");

const { postJson } = require("./httpJson");

class ApiError extends Error {
  /** @param {{status:number, body:any, message?:string}} opts */
  constructor({ status, body, message }) {
    super(message || `EnergyGrid API error (${status})`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

function md5Hex(input) {
  return crypto.createHash("md5").update(input).digest("hex");
}

function normalizeBaseUrl(baseUrl) {
  return baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
}

function normalizePath(endpointPath) {
  if (!endpointPath.startsWith("/")) return `/${endpointPath}`;
  return endpointPath;
}

class EnergyGridApi {
  /**
   * @param {{baseUrl:string, token:string, endpointPath:string}} opts
   */
  constructor({ baseUrl, token, endpointPath }) {
    this.baseUrl = normalizeBaseUrl(baseUrl);
    this.token = token;
    this.endpointPath = normalizePath(endpointPath);
  }

  /**
   * POST /device/real/query
   * @param {string[]} snList
   */
  async queryDevices(snList) {
    if (!Array.isArray(snList)) {
      throw new Error("snList must be an array");
    }

    const timestamp = Date.now().toString();
    const signature = md5Hex(this.endpointPath + this.token + timestamp);

    const url = `${this.baseUrl}${this.endpointPath}`;

    const { status, body } = await postJson({
      url,
      headers: {
        timestamp,
        signature,
      },
      json: { sn_list: snList },
      timeoutMs: 10_000,
    });

    if (status < 200 || status >= 300) {
      throw new ApiError({ status, body });
    }

    if (!body || !body.data || !Array.isArray(body.data)) {
      throw new ApiError({
        status: 500,
        body,
        message: "Invalid response shape from EnergyGrid API",
      });
    }

    return body;
  }
}

module.exports = { EnergyGridApi, ApiError };

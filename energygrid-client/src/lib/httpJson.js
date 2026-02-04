const http = require("http");
const https = require("https");

function readStream(stream) {
  return new Promise((resolve, reject) => {
    let data = "";
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => (data += chunk));
    stream.on("end", () => resolve(data));
    stream.on("error", reject);
  });
}

/**
 * @param {{
 *  url: string,
 *  headers?: Record<string,string>,
 *  json: any,
 *  timeoutMs?: number
 * }} opts
 * @returns {Promise<{status:number, headers:Record<string,string|string[]>, body:any}>}
 */
async function postJson(opts) {
  const { url, headers = {}, json, timeoutMs = 10_000 } = opts;

  const parsed = new URL(url);
  const transport = parsed.protocol === "https:" ? https : http;

  const payload = JSON.stringify(json);

  const requestOptions = {
    protocol: parsed.protocol,
    hostname: parsed.hostname,
    port: parsed.port || (parsed.protocol === "https:" ? 443 : 80),
    path: parsed.pathname + parsed.search,
    method: "POST",
    headers: {
      "content-type": "application/json",
      "content-length": Buffer.byteLength(payload),
      ...headers,
    },
  };

  return new Promise((resolve, reject) => {
    const req = transport.request(requestOptions, async (res) => {
      try {
        const text = await readStream(res);
        let body;
        try {
          body = text ? JSON.parse(text) : null;
        } catch {
          body = text;
        }

        resolve({
          status: res.statusCode || 0,
          headers: res.headers,
          body,
        });
      } catch (err) {
        reject(err);
      }
    });

    req.on("error", (err) => reject(err));

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error("Request timed out"));
    });

    req.write(payload);
    req.end();
  });
}

module.exports = { postJson };

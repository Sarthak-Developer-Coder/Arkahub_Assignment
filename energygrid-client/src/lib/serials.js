function generateSerialNumbers(count) {
  if (!Number.isFinite(count) || count < 0) {
    throw new Error("count must be a non-negative number");
  }

  const serials = [];
  for (let i = 0; i < count; i++) {
    serials.push(`SN-${String(i).padStart(3, "0")}`);
  }
  return serials;
}

function chunk(items, size) {
  if (!Array.isArray(items)) throw new Error("items must be an array");
  if (!Number.isFinite(size) || size <= 0) throw new Error("size must be > 0");

  const out = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

module.exports = { generateSerialNumbers, chunk };

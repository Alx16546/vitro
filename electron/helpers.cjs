const fs = require("fs");

function fnv1a64Hex(input) {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const buf = Buffer.from(String(input), "utf8");
  for (const byte of buf) {
    hash ^= BigInt(byte);
    hash = (hash * prime) & 0xffffffffffffffffn;
  }
  return hash.toString(16).padStart(16, "0");
}

function cleanTitle(raw) {
  let out = "";
  let parenDepth = 0;
  let bracketDepth = 0;
  for (const ch of raw) {
    if (ch === "(") parenDepth++;
    else if (ch === ")") {
      if (parenDepth > 0) parenDepth--;
    } else if (ch === "[") bracketDepth++;
    else if (ch === "]") {
      if (bracketDepth > 0) bracketDepth--;
    } else if (parenDepth === 0 && bracketDepth === 0) {
      out += ch;
    }
  }
  const collapsed = out.trim().replace(/\s+/g, " ");
  return collapsed || raw.trim();
}

function tokenizeArgs(input) {
  const tokens = [];
  let current = "";
  let inQuotes = false;
  let hasToken = false;
  for (const ch of input) {
    if (ch === '"') {
      inQuotes = !inQuotes;
      hasToken = true;
    } else if (/\s/.test(ch) && !inQuotes) {
      if (hasToken) {
        tokens.push(current);
        current = "";
        hasToken = false;
      }
    } else {
      current += ch;
      hasToken = true;
    }
  }
  if (hasToken) tokens.push(current);
  return tokens;
}

function expandEmulatorArgs(rawArgs, romPath, romDir, romName) {
  const effective = rawArgs && rawArgs.trim() ? rawArgs : '"{rom}"';
  return tokenizeArgs(effective).map((tok) =>
    tok
      .replace(/\{rom\}/g, () => romPath)
      .replace(/\{romDir\}/g, () => romDir)
      .replace(/\{romName\}/g, () => romName),
  );
}

function isAllowedExternalUrl(url) {
  if (typeof url !== "string" || !url.trim()) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "steam:"
    );
  } catch {
    return false;
  }
}

function isValidSteamAppId(appid) {
  return /^\d+$/.test(String(appid ?? ""));
}

function shouldExcludeSteam(appid, name) {
  if (String(appid) === "228980") return true;
  if (typeof name !== "string") return true;
  return (
    name.startsWith("Proton") ||
    name.startsWith("Steam Linux Runtime") ||
    name.startsWith("Steamworks")
  );
}

function sanitizeCacheKey(key, fallbackInput) {
  const cleaned = String(key ?? "").replace(/[^a-zA-Z0-9_-]/g, "_");
  return cleaned || fnv1a64Hex(fallbackInput);
}

function writeFileAtomic(targetPath, data) {
  const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmpPath, data);
    fs.renameSync(tmpPath, targetPath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup errors
    }
    throw err;
  }
}

module.exports = {
  fnv1a64Hex,
  cleanTitle,
  tokenizeArgs,
  expandEmulatorArgs,
  isAllowedExternalUrl,
  isValidSteamAppId,
  shouldExcludeSteam,
  sanitizeCacheKey,
  writeFileAtomic,
};

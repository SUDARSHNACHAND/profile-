"use strict";

const crypto = require("crypto");
const fs = require("fs");

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };

function isValidSixDigitPin(pin) {
  return typeof pin === "string" && /^\d{6}$/.test(pin);
}

function hashPin(pin, existingSaltHex) {
  if (!isValidSixDigitPin(pin)) {
    throw new Error("PIN must be exactly 6 digits.");
  }
  const salt = existingSaltHex || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(pin, salt, 64, SCRYPT_PARAMS).toString("hex");
  return { salt, hash: derived };
}

function verifyPinHash(pin, saltHex, expectedHashHex) {
  if (!isValidSixDigitPin(pin) || !saltHex || !expectedHashHex) {
    return false;
  }
  const actualBuf = crypto.scryptSync(pin, saltHex, 64, SCRYPT_PARAMS);
  const expectedBuf = Buffer.from(expectedHashHex, "hex");
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function parseEnvFile(filePath) {
  const result = {};
  if (!fs.existsSync(filePath)) {
    return result;
  }
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim();
    result[key] = val;
  }
  return result;
}

function writeEnvFile(filePath, values) {
  const orderedKeys = [
    "PORT",
    "SESSION_SECRET",
    "ADMIN_PIN_SALT",
    "ADMIN_PIN_HASH",
  ];
  const seen = new Set();
  const lines = ["# Portfolio Backend Secrets (auto-managed, do not commit)"];

  for (const key of orderedKeys) {
    if (values[key] !== undefined) {
      lines.push(`${key}=${values[key]}`);
      seen.add(key);
    }
  }
  for (const [key, val] of Object.entries(values)) {
    if (!seen.has(key) && val !== undefined) {
      lines.push(`${key}=${val}`);
    }
  }
  fs.writeFileSync(filePath, `${lines.join("\n")}\n`, { encoding: "utf8", mode: 0o600 });
}

function signToken(token, secret) {
  const sig = crypto.createHmac("sha256", secret).update(token).digest("hex");
  return `${token}.${sig}`;
}

function verifySignedToken(signedValue, secret) {
  if (typeof signedValue !== "string" || !secret) return null;
  const dot = signedValue.indexOf(".");
  if (dot <= 0) return null;
  const token = signedValue.slice(0, dot);
  const sigHex = signedValue.slice(dot + 1);
  const expectedHex = crypto.createHmac("sha256", secret).update(token).digest("hex");

  const sigBuf = Buffer.from(sigHex, "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;
  return token;
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (typeof cookieHeader !== "string" || !cookieHeader) return cookies;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    cookies[name] = decodeURIComponent(val);
  }
  return cookies;
}

module.exports = {
  isValidSixDigitPin,
  hashPin,
  verifyPinHash,
  parseEnvFile,
  writeEnvFile,
  signToken,
  verifySignedToken,
  parseCookies,
};

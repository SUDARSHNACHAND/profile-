"use strict";

const crypto = require("crypto");
const path = require("path");
const {
  isValidSixDigitPin,
  hashPin,
  parseEnvFile,
  writeEnvFile,
} = require("./lib/security");

const ENV_PATH = path.join(__dirname, ".env");
const arg = process.argv[2];

let pin = arg;
let generated = false;

if (!pin || pin === "--random") {
  pin = String(crypto.randomInt(100000, 1000000));
  generated = true;
}

if (!isValidSixDigitPin(pin)) {
  console.error("Usage: node set-pin.js <6-digit-pin> | --random");
  process.exit(1);
}

const existing = parseEnvFile(ENV_PATH);
const { salt, hash } = hashPin(pin);

const updated = {
  PORT: existing.PORT || "4173",
  SESSION_SECRET: existing.SESSION_SECRET || crypto.randomBytes(32).toString("hex"),
  ADMIN_PIN_SALT: salt,
  ADMIN_PIN_HASH: hash,
};

writeEnvFile(ENV_PATH, updated);
console.log(
  generated
    ? `INITIAL_ADMIN_PIN=${pin}`
    : "Admin 6-digit PIN updated and scrypt-hashed in .env."
);

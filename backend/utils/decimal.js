import mongoose from 'mongoose';
import { MAX_MONETARY_INR } from '../config/constants.js';

const DECIMAL_PATTERN = /^\d+(?:\.\d{1,2})?$/;

export function toDecimal128(value, fieldName = 'amount') {
  if (value instanceof mongoose.Types.Decimal128) {
    return value;
  }
  const normalized = typeof value === 'number' ? value.toString() : String(value ?? '').trim();
  if (!DECIMAL_PATTERN.test(normalized)) {
    throw new Error(`${fieldName} must be a non-negative decimal with at most 2 decimal places.`);
  }
  const numeric = Number(normalized);
  if (!Number.isFinite(numeric) || numeric < 0 || numeric > MAX_MONETARY_INR) {
    throw new Error(`${fieldName} must be between 0 and ${MAX_MONETARY_INR}.`);
  }
  return mongoose.Types.Decimal128.fromString(normalized);
}

export function isValidNonNegativeDecimal128(value) {
  if (value == null) return false;
  const raw = value instanceof mongoose.Types.Decimal128 ? value.toString() : String(value).trim();
  if (!DECIMAL_PATTERN.test(raw)) return false;
  const numeric = Number(raw);
  return Number.isFinite(numeric) && numeric >= 0 && numeric <= MAX_MONETARY_INR;
}

export function decimal128ToFixedString(value) {
  if (value == null) return '0.00';
  const raw = (value instanceof mongoose.Types.Decimal128 ? value.toString() : String(value)).trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(raw)) return '0.00';
  const [intPart, fracPart = ''] = raw.split('.');
  const paddedFrac = `${fracPart}00`.slice(0, 2);
  return `${intPart}.${paddedFrac}`;
}

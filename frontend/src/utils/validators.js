const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DECIMAL_REGEX = /^\d+(?:\.\d{1,2})?$/;

export function isRequired(value) {
  return value != null && String(value).trim().length > 0;
}

export function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_REGEX.test(value.trim()) && value.trim().length <= 254;
}

export function hasLengthBetween(value, min, max) {
  if (typeof value !== 'string') return false;
  const len = value.trim().length;
  return len >= min && len <= max;
}

export function isNonNegativeDecimal(value, max = 1_000_000_000_000) {
  const str = String(value ?? '').trim();
  if (!DECIMAL_REGEX.test(str)) return false;
  const num = Number(str);
  return Number.isFinite(num) && num >= 0 && num <= max;
}

export function validateFields(rules = {}) {
  const errors = {};
  for (const [field, validatorFn] of Object.entries(rules)) {
    const message = validatorFn();
    if (message) {
      errors[field] = message;
    }
  }
  return errors;
}

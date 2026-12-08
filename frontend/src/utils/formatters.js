const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrCompactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 2,
});

const istDateFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const istDateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

/**
 * Formats a Decimal128 / numeric string into Indian Rupee grouping without
 * losing precision through IEEE-754 float conversion (SAFE-07 / DASH-05).
 */
function formatDecimalStringINR(rawStr) {
  const trimmed = String(rawStr).trim();
  const match = /^([+-])?(\d+)(?:\.(\d+))?$/.exec(trimmed);
  if (!match) return null;

  const sign = match[1] === '-' ? '-' : '';
  const intDigits = match[2].replace(/^0+(?=\d)/, '');
  const fracRaw = match[3] || '';

  // Round to 2 decimal places using BigInt-safe digit arithmetic if >2 decimals
  let intVal = intDigits;
  let fracVal = fracRaw.slice(0, 2).padEnd(2, '0');
  if (fracRaw.length > 2 && fracRaw[2] >= '5') {
    const scaled = BigInt(`${intDigits}${fracRaw.slice(0, 2)}`) + 1n;
    const scaledStr = scaled.toString().padStart(3, '0');
    intVal = scaledStr.slice(0, -2);
    fracVal = scaledStr.slice(-2);
  }

  // Indian numbering grouping: last 3 digits, then groups of 2
  let groupedInt = intVal;
  if (intVal.length > 3) {
    const lastThree = intVal.slice(-3);
    const rest = intVal.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    groupedInt = `${rest},${lastThree}`;
  }

  return `${sign}₹${groupedInt}.${fracVal}`;
}

export function formatINR(value, { compact = false } = {}) {
  if (value == null || value === '') return inrFormatter.format(0);
  const raw = typeof value === 'object' && value.$numberDecimal ? value.$numberDecimal : value;
  if (!compact) {
    const exact = formatDecimalStringINR(raw);
    if (exact !== null) return exact;
  }
  const num = Number(raw);
  if (!Number.isFinite(num)) return inrFormatter.format(0);
  return compact ? inrCompactFormatter.format(num) : inrFormatter.format(num);
}

export function formatISTDate(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return `${istDateFormatter.format(date)} IST`;
}

export function formatISTDateTime(value) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return `${istDateTimeFormatter.format(date)} IST`;
}

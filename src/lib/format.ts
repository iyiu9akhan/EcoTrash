const BDT = '৳';

const bdtNumberFormatter = new Intl.NumberFormat('en-BD', {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

const bdtCompactFormatter = new Intl.NumberFormat('en-BD', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const kgFormatter = new Intl.NumberFormat('en-BD', {
  maximumFractionDigits: 3,
});

const dhakaTimeZone = 'Asia/Dhaka';

const dhakaDateFormatter = new Intl.DateTimeFormat('en-BD', {
  timeZone: dhakaTimeZone,
  dateStyle: 'medium',
});

const dhakaDateTimeFormatter = new Intl.DateTimeFormat('en-BD', {
  timeZone: dhakaTimeZone,
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZoneName: 'short',
});

const dhakaTimeFormatter = new Intl.DateTimeFormat('en-BD', {
  timeZone: dhakaTimeZone,
  hour: '2-digit',
  minute: '2-digit',
  timeZoneName: 'short',
});

const dhakaDateInputFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: dhakaTimeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Formats an amount as Bangladeshi Taka, e.g. `৳1,250`. */
export function formatBdt(amount: number): string {
  if (!Number.isFinite(amount)) {
    return `${BDT}0`;
  }
  return `${BDT}${bdtNumberFormatter.format(amount)}`;
}

/** Explicit currency label for tables and receipts, e.g. `৳1,250 BDT`. */
export function formatBdtLabel(amount: number): string {
  return `${formatBdt(amount)} BDT`;
}

/** Compact revenue helper, e.g. `৳12.5K`. */
export function formatBdtCompact(amount: number): string {
  if (!Number.isFinite(amount)) {
    return `${BDT}0`;
  }
  return `${BDT}${bdtCompactFormatter.format(amount)}`;
}

/** Formatted weight in kilograms, e.g. `12.5 kg`. */
export function formatKg(amount: number): string {
  if (!Number.isFinite(amount)) {
    return '0 kg';
  }
  return `${kgFormatter.format(amount)} kg`;
}

function toDate(value: Date | string | number): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Calendar date in Asia/Dhaka (Bangladesh Standard Time). */
export function formatDhakaDate(value: Date | string | number): string {
  const date = toDate(value);
  return date ? dhakaDateFormatter.format(date) : '—';
}

/** Date and time in Asia/Dhaka, including the GMT+6 zone label. */
export function formatDhakaDateTime(value: Date | string | number): string {
  const date = toDate(value);
  return date ? dhakaDateTimeFormatter.format(date) : '—';
}

/** Clock time in Asia/Dhaka. */
export function formatDhakaTime(value: Date | string | number): string {
  const date = toDate(value);
  return date ? dhakaTimeFormatter.format(date) : '—';
}

/**
 * `YYYY-MM-DD` for a date input, resolved in Asia/Dhaka. Using the local
 * calendar day keeps "today" correct even when the device clock is in
 * another time zone.
 */
export function formatDhakaDateInput(value: Date | string | number): string {
  const date = toDate(value);
  if (!date) {
    return '';
  }

  const parts = dhakaDateInputFormatter.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((entry) => entry.type === type)?.value ?? '';

  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** Today's calendar date in Asia/Dhaka as `YYYY-MM-DD`. */
export function todayInDhaka(): string {
  return formatDhakaDateInput(new Date());
}

/** A `YYYY-MM-DD` date `days` from today, in Asia/Dhaka. */
export function dhakaDateDaysFromNow(days: number): string {
  return formatDhakaDateInput(new Date(Date.now() + days * 86_400_000));
}

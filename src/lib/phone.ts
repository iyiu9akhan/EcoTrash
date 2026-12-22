/**
 * Normalizes local or prefix-less Bangladeshi mobile numbers (`01XXXXXXXXX` or
 * `8801XXXXXXXXX`) to E.164 (`+8801XXXXXXXXX`). Strips common whitespace and
 * punctuation separators while leaving other international numbers intact.
 */
export function normalizeBangladeshPhone(raw: string): string {
  const stripped = raw.trim().replace(/[\s\-()]/g, '');
  if (!stripped) {
    return '';
  }

  if (/^01\d{9}$/.test(stripped)) {
    return `+880${stripped.slice(1)}`;
  }

  if (/^8801\d{9}$/.test(stripped)) {
    return `+${stripped}`;
  }

  return stripped;
}

/**
 * Validates an optional phone number after Bangladesh normalization against
 * standard E.164 format (`+8801XXXXXXXXX` or international `+...`).
 */
export function isValidOptionalPhone(raw: string): boolean {
  const normalized = normalizeBangladeshPhone(raw);
  if (normalized === '') {
    return true;
  }
  return /^\+?[1-9]\d{1,14}$/.test(normalized);
}

/**
 * Display-only helper: renders a stored Bangladeshi number in the familiar
 * local `01XXXXXXXXX` form. Storage stays E.164 (`+8801XXXXXXXXX`); other
 * international numbers are returned unchanged.
 */
export function formatBangladeshPhoneForDisplay(raw: string | null | undefined): string {
  if (!raw) {
    return '';
  }

  const stripped = raw.trim().replace(/[\s\-()]/g, '');
  if (!stripped) {
    return '';
  }

  if (/^01\d{9}$/.test(stripped)) {
    return stripped;
  }

  const withoutPlus = stripped.startsWith('+') ? stripped.slice(1) : stripped;
  if (/^8801\d{9}$/.test(withoutPlus)) {
    return `0${withoutPlus.slice(-10)}`;
  }

  return raw.trim();
}

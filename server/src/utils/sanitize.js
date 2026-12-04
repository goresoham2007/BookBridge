const SENSITIVE_KEYS = new Set([
  'password',
  'currentPassword',
  'newPassword',
  'confirmPassword',
  'token',
]);

export function sanitizeText(value) {
  return value
    .trim()
    .replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;'));
}

export function sanitizeValue(input, key = '') {
  if (SENSITIVE_KEYS.has(key)) {
    return input;
  }
  if (typeof input === 'string') {
    return sanitizeText(input);
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeValue(item));
  }
  if (input && typeof input === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(input)) {
      out[k] = sanitizeValue(v, k);
    }
    return out;
  }
  return input;
}

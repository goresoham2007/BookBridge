import crypto from 'crypto';

export function createBookSlug(title) {
  const base = String(title || 'book')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60);

  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base || 'book'}-${suffix}`;
}

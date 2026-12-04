import crypto from 'crypto';
import { env } from './env.js';
import { AppError } from '../utils/AppError.js';

function assertCloudinaryConfigured() {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new AppError(
      'Image/document upload service is not configured. Please set Cloudinary environment variables.',
      503,
      'UPLOAD_NOT_CONFIGURED'
    );
  }
}

export function detectMagicMime(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  // PDF: %PDF
  if (buffer.subarray(0, 4).toString('ascii') === '%PDF') {
    return 'application/pdf';
  }
  return null;
}

function signParams(params) {
  const sorted = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');

  return crypto
    .createHash('sha1')
    .update(`${sorted}${env.CLOUDINARY_API_SECRET}`)
    .digest('hex');
}

export async function uploadBufferToCloudinary(
  buffer,
  { folder = 'bookbridge/uploads', allowedMimes = ['image/jpeg', 'image/png', 'image/webp'], resourceType = 'image' } = {}
) {
  assertCloudinaryConfigured();

  const detectedMime = detectMagicMime(buffer);
  if (!detectedMime || !allowedMimes.includes(detectedMime)) {
    throw new AppError(
      'Invalid file content. Allowed formats: ' + allowedMimes.join(', '),
      400,
      'INVALID_FILE_TYPE'
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = `${crypto.randomUUID()}`;
  const signPayload = { folder, public_id: publicId, timestamp };
  const signature = signParams(signPayload);

  const form = new FormData();
  const blob = new Blob([buffer], { type: detectedMime });
  form.append('file', blob, `${publicId}`);
  form.append('api_key', env.CLOUDINARY_API_KEY);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('public_id', publicId);
  form.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;
  const response = await fetch(endpoint, { method: 'POST', body: form });
  const data = await response.json();

  if (!response.ok) {
    throw new AppError(data?.error?.message || 'Cloud upload failed', 502, 'UPLOAD_FAILED');
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
    bytes: data.bytes,
    format: data.format,
  };
}

export async function deleteFromCloudinary(publicId, resourceType = 'image') {
  if (!publicId || !env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    return;
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signParams({ public_id: publicId, timestamp });
  const form = new FormData();
  form.append('public_id', publicId);
  form.append('api_key', env.CLOUDINARY_API_KEY);
  form.append('timestamp', String(timestamp));
  form.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/${resourceType}/destroy`;
  await fetch(endpoint, { method: 'POST', body: form }).catch(() => {});
}

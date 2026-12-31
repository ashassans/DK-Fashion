import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { detectImageMagicBytes } from './security';

export interface StoredUpload {
  url: string;
  public_id: string;
  mimeType: string;
  sizeBytes: number;
  provider: 'local' | 'cloudinary';
}

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_UPLOAD_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

function ensureUploadsDir(): void {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function resolveSafeUploadPath(filename: string): string | null {
  const safeBase = path.basename(filename);
  const resolved = path.resolve(UPLOADS_DIR, safeBase);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env['CLOUDINARY_CLOUD_NAME'] &&
      process.env['CLOUDINARY_API_KEY'] &&
      process.env['CLOUDINARY_API_SECRET'],
  );
}

async function uploadToCloudinary(
  buffer: Buffer,
  mime: string,
  publicId: string,
): Promise<StoredUpload> {
  const cloudName = process.env['CLOUDINARY_CLOUD_NAME']!;
  const apiKey = process.env['CLOUDINARY_API_KEY']!;
  const apiSecret = process.env['CLOUDINARY_API_SECRET']!;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = 'maison-kala';

  const toSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(toSign).digest('hex');

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: mime });
  formData.append('file', blob, `${publicId}`);
  formData.append('api_key', apiKey);
  formData.append('timestamp', timestamp);
  formData.append('folder', folder);
  formData.append('public_id', publicId);
  formData.append('signature', signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: 'POST', body: formData },
  );

  if (!response.ok) {
    throw new Error(`Cloudinary upload failed with HTTP ${response.status}`);
  }

  const data = (await response.json()) as {
    secure_url?: string;
    public_id?: string;
    bytes?: number;
  };
  if (!data.secure_url || !data.public_id) {
    throw new Error('Cloudinary did not return a valid URL');
  }

  return {
    url: data.secure_url,
    public_id: data.public_id,
    mimeType: mime,
    sizeBytes: data.bytes ?? buffer.length,
    provider: 'cloudinary',
  };
}

export async function storeImageBuffer(
  buffer: Buffer,
  declaredMime: string,
): Promise<StoredUpload> {
  if (!buffer || buffer.length === 0) {
    throw new Error('Uploaded file is empty');
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds maximum allowed size of 5 MB');
  }
  if (!ALLOWED_UPLOAD_MIMES.has(declaredMime)) {
    throw new Error('Unsupported MIME type. Allowed: JPEG, PNG, WebP, GIF');
  }

  const detected = detectImageMagicBytes(buffer);
  if (!detected) {
    throw new Error('File content does not match a valid image signature');
  }

  const uniqueId = `${Date.now()}-${crypto.randomUUID()}`;

  if (isCloudinaryConfigured()) {
    return uploadToCloudinary(buffer, detected.mime, uniqueId);
  }

  ensureUploadsDir();
  const filename = `${uniqueId}.${detected.ext}`;
  const destination = resolveSafeUploadPath(filename);
  if (!destination) {
    throw new Error('Invalid destination path');
  }
  fs.writeFileSync(destination, buffer, { mode: 0o644 });

  return {
    url: `/uploads/${filename}`,
    public_id: `local_${uniqueId}`,
    mimeType: detected.mime,
    sizeBytes: buffer.length,
    provider: 'local',
  };
}

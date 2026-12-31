import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPassword,
  verifyPassword,
  hashToken,
  generateOpaqueToken,
  slugify,
  isSafeMediaUrl,
  detectImageMagicBytes,
  SlidingWindowRateLimiter,
} from './security';

test('scrypt password hash verifies valid password and rejects wrong password', () => {
  const hash = hashPassword('Str0ng!Pass#2026');
  assert.equal(verifyPassword('Str0ng!Pass#2026', hash), true);
  assert.equal(verifyPassword('WrongPass', hash), false);
  assert.equal(verifyPassword('Str0ng!Pass#2026', 'malformed'), false);
});

test('opaque API tokens hash deterministically without storing plaintext', () => {
  const token = generateOpaqueToken('mk_live_');
  assert.ok(token.plaintext.startsWith('mk_live_'));
  assert.equal(hashToken(token.plaintext), token.hash);
  assert.notEqual(token.plaintext, token.hash);
});

test('slugify normalizes diacritics and punctuation', () => {
  assert.equal(slugify('Maison Kāla — Trench Coat #01!'), 'maison-kala-trench-coat-01');
  assert.equal(slugify('   '), 'item');
});

test('isSafeMediaUrl rejects javascript and data URIs', () => {
  assert.equal(isSafeMediaUrl('/uploads/abc.jpg'), true);
  assert.equal(isSafeMediaUrl('https://res.cloudinary.com/demo/image/upload/v1/coat.jpg'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeMediaUrl('//evil.example/a.jpg'), false);
  assert.equal(isSafeMediaUrl('/../etc/passwd'), false);
});

test('detectImageMagicBytes identifies real image formats and blocks text payloads', () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
  const html = Buffer.from('<html><script>alert(1)</script></html>');

  assert.equal(detectImageMagicBytes(png)?.mime, 'image/png');
  assert.equal(detectImageMagicBytes(jpg)?.mime, 'image/jpeg');
  assert.equal(detectImageMagicBytes(html), null);
});

test('SlidingWindowRateLimiter enforces limit and resets after window', () => {
  const limiter = new SlidingWindowRateLimiter(2, 1000);
  const t0 = 10_000;
  assert.equal(limiter.check('tok1', t0).allowed, true);
  assert.equal(limiter.check('tok1', t0 + 100).allowed, true);
  assert.equal(limiter.check('tok1', t0 + 200).allowed, false);
  assert.equal(limiter.check('tok1', t0 + 1200).allowed, true);
});

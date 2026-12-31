import crypto from 'node:crypto';
import dotenv from 'dotenv';
dotenv.config();

import { storeDb } from '../server/db/store';
import { hashPassword } from '../server/lib/security';

const email = (process.env['ADMIN_EMAIL'] || process.argv[2] || '').trim().toLowerCase();
const password = process.env['ADMIN_PASSWORD'] || process.argv[3] || '';
const name = (process.argv[4] || 'Store Administrator').trim();

if (!email || !password || password.length < 8) {
  console.error('Usage: ADMIN_EMAIL=... ADMIN_PASSWORD=... npx tsx scripts/seed-admin.ts');
  console.error('   or: npx tsx scripts/seed-admin.ts <email> <password(min 8 chars)> [name]');
  process.exit(1);
}

storeDb.transaction((db) => {
  const existing = db.users.find((u) => u.email.toLowerCase() === email);
  if (existing) {
    existing.passwordHash = hashPassword(password);
    existing.name = name;
    console.log(`Updated admin password for ${email}`);
  } else {
    db.users.push({
      id: `usr_${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      role: 'admin',
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    });
    console.log(`Created admin account: ${email}`);
  }
});

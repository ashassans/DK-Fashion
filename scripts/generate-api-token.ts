import crypto from 'node:crypto';
import { storeDb } from '../server/db/store';
import { generateOpaqueToken } from '../server/lib/security';

const name = (process.argv[2] || 'n8n CLI Token').trim();
const generated = generateOpaqueToken('mk_live_');

storeDb.transaction((db) => {
  db.apiTokens.unshift({
    id: `tok_${crypto.randomUUID().slice(0, 8)}`,
    name,
    tokenPrefix: generated.displayPrefix,
    tokenHash: generated.hash,
    scopes: ['products:read', 'products:write', 'categories:read', 'uploads:write', 'orders:read', 'stats:read'],
    expiresAt: new Date(Date.now() + 90 * 86_400_000).toISOString(),
    revokedAt: null,
    lastUsedAt: null,
    createdBy: 'cli',
    createdAt: new Date().toISOString(),
  });
});

console.log('Generated Bearer API Token (shown ONCE — store only in n8n):');
console.log(generated.plaintext);
console.log('SHA-256 hash saved to DB:');
console.log(generated.hash);

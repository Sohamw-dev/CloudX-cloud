import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { decryptSecret, encryptSecret, sha256Hex } from '../../src/utils/encryption.js';

describe('Token Encryption Utility (AES-256-GCM)', () => {
  const validKey = randomBytes(32).toString('hex');

  it('encrypts and decrypts refresh tokens symmetrically', () => {
    const token = 'ya29.a0AfH6SMC_sample_oauth_refresh_token';
    const ciphertext = encryptSecret(token, validKey);

    expect(ciphertext).not.toContain(token);
    expect(ciphertext.split(':')).toHaveLength(3);
    expect(decryptSecret(ciphertext, validKey)).toBe(token);
  });

  it('fails cleanly when encryption key is missing or ciphertext is tampered', () => {
    expect(() => encryptSecret('secret', '')).toThrow(/TOKEN_ENCRYPTION_KEY/);

    const ciphertext = encryptSecret('secret', validKey);
    const tampered = `${ciphertext.slice(0, -2)}ff`;
    expect(() => decryptSecret(tampered, validKey)).toThrow();
  });

  it('computes deterministic SHA-256 hashes', () => {
    expect(sha256Hex('cloudx')).toHaveLength(64);
  });
});

import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { ApiError } from './ApiError.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

function parseEncryptionKey(hexKey: string): Buffer {
  if (!hexKey || !/^[0-9a-fA-F]{64}$/.test(hexKey)) {
    throw ApiError.serviceUnavailable(
      'TOKEN_ENCRYPTION_KEY is not configured with a valid 64-char hex key'
    );
  }
  return Buffer.from(hexKey, 'hex');
}

/**
 * Encrypts sensitive provider tokens (OAuth access/refresh tokens) using AES-256-GCM.
 */
export function encryptSecret(plaintext: string, hexKey: string): string {
  const key = parseEncryptionKey(hexKey);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts AES-256-GCM encrypted token payloads stored in MongoDB.
 */
export function decryptSecret(payload: string, hexKey: string): string {
  const key = parseEncryptionKey(hexKey);
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw ApiError.badRequest('Malformed encrypted token payload', null, 'INVALID_CIPHERTEXT');
  }

  const [ivHex, tagHex, cipherHex] = parts;
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(cipherHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

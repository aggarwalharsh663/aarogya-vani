const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// AES-256-GCM authenticated encryption for sensitive clinical patient data at rest
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits for GCM
const TAG_LENGTH = 16; // 128 bits auth tag

const KEY_FILE_PATH = process.env.ENCRYPTION_KEY_PATH
  ? path.resolve(process.env.ENCRYPTION_KEY_PATH)
  : path.resolve(__dirname, '../../.encryption.key');

let encryptionKey;
let keySource = 'env';

if (process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.length >= 32) {
  encryptionKey = Buffer.from(process.env.ENCRYPTION_KEY.slice(0, 32), 'utf-8');
  keySource = 'env';
} else {
  // Check if persisted encryption key exists on disk (persists across container restarts)
  if (fs.existsSync(KEY_FILE_PATH)) {
    try {
      const storedKeyHex = fs.readFileSync(KEY_FILE_PATH, 'utf8').trim();
      encryptionKey = Buffer.from(storedKeyHex, 'hex');
      keySource = 'persisted_file';
      console.log('[CRYPTO] Loaded persistent encryption key from disk (.encryption.key). Data remains readable across restarts.');
    } catch (e) {
      console.warn('[CRYPTO] Failed to read key file, generating new ephemeral key:', e.message);
    }
  }

  if (!encryptionKey || encryptionKey.length !== 32) {
    encryptionKey = crypto.randomBytes(32);
    keySource = 'generated';
    try {
      fs.writeFileSync(KEY_FILE_PATH, encryptionKey.toString('hex'), { mode: 0o600 });
      console.log('[CRYPTO] Generated and saved persistent encryption key to disk (.encryption.key).');
    } catch (e) {
      console.warn('[CRYPTO] Could not persist key to disk, operating with in-memory key:', e.message);
    }
  }
}

/**
 * Encrypts a plaintext string or object to an authenticated string: iv:authTag:ciphertext
 */
function encrypt(data) {
  if (data === null || data === undefined) return null;
  const plaintext = typeof data === 'object' ? JSON.stringify(data) : String(data);
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, encryptionKey, iv);
  
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();
  
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypts an encrypted string (iv:authTag:ciphertext) back to original text or parsed JSON
 */
function decrypt(ciphertext) {
  if (!ciphertext || typeof ciphertext !== 'string') return ciphertext;
  
  const parts = ciphertext.split(':');
  if (parts.length !== 3) {
    return ciphertext; // Non-ciphertext or unencrypted format
  }
  
  try {
    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encryptedText = parts[2];
    
    const decipher = crypto.createDecipheriv(ALGORITHM, encryptionKey, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    try {
      return JSON.parse(decrypted);
    } catch {
      return decrypted;
    }
  } catch (err) {
    console.error('[CRYPTO ERROR] Decryption failed or authentication tag mismatch:', err.message);
    return '[Decryption Failure: Corrupted or Invalid Key]';
  }
}

module.exports = {
  encrypt,
  decrypt,
  getKeySource: () => keySource,
  getKeyFilePath: () => KEY_FILE_PATH
};

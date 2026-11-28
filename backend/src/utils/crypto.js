const crypto = require('crypto');

// AES-256-GCM encryption helper for sensitive clinical patient data at rest
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits recommended for GCM
const TAG_LENGTH = 16; // 128 bits auth tag

let encryptionKey = process.env.ENCRYPTION_KEY;

if (!encryptionKey || encryptionKey.length < 32) {
  // Ephemeral development key with security alert
  encryptionKey = crypto.createHash('sha256').update(process.env.JWT_SECRET || 'aarogya-vani-dev-key').digest();
  console.warn('[SECURITY WARNING] No ENCRYPTION_KEY set. Using derived fallback key for development session encryption at rest.');
} else {
  encryptionKey = Buffer.from(encryptionKey.slice(0, 32), 'utf-8');
}

/**
 * Encrypts a plaintext string or object to an encrypted string: iv:authTag:ciphertext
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
    // Not in iv:tag:data format (e.g. unencrypted mock data)
    return ciphertext;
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
  decrypt
};

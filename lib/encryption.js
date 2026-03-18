import crypto from 'crypto';

const E2E_KEY = process.env.E2E_ENCRYPTION_KEY;

if (!E2E_KEY) {
  throw new Error('E2E_ENCRYPTION_KEY is not configured.');
}

const ENCRYPTION_KEY = crypto
  .createHash('sha256')
  .update(E2E_KEY)
  .digest();

/**
 * Encrypt data for end-to-end encryption
 * @param {any} data - Data to encrypt
 * @returns {string} - Encrypted data in format: iv:tag:encrypted
 */
export function encryptE2E(data) {
  try {
    const jsonString = JSON.stringify(data);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
    
    const encrypted = Buffer.concat([
      cipher.update(jsonString, 'utf8'),
      cipher.final(),
    ]);
    
    const tag = cipher.getAuthTag();
    const result = `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
    
    return result;
  } catch (error) {
    throw new Error(`Encryption failed: ${error.message}`);
  }
}

/**
 * Decrypt end-to-end encrypted data
 * @param {string} encrypted - Encrypted data in format: iv:tag:encrypted
 * @returns {any} - Decrypted data
 */
export function decryptE2E(encrypted) {
  try {
    const [ivHex, tagHex, encryptedHex] = encrypted.split(':');
    
    if (!ivHex || !tagHex || !encryptedHex) {
      throw new Error('Invalid encrypted format');
    }
    
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');
    const encryptedData = Buffer.from(encryptedHex, 'hex');
    
    const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
    decipher.setAuthTag(tag);
    
    const decrypted = Buffer.concat([
      decipher.update(encryptedData),
      decipher.final(),
    ]);
    
    return JSON.parse(decrypted.toString('utf8'));
  } catch (error) {
    throw new Error(`Decryption failed: ${error.message}`);
  }
}

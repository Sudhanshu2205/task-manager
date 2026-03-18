import axios from 'axios';

/**
 * Client-side E2E encryption utilities for axios
 */

let cachedKey = null;

async function getEncryptionKey() {
  if (cachedKey) return cachedKey;
  
  try {
    const response = await fetch('/api/encryption-key', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch encryption key');
    }
    
    const data = await response.json();
    cachedKey = data.key;
    return cachedKey;
  } catch (error) {
    console.error('Error fetching encryption key:', error);
    throw error;
  }
}

function deriveEncryptionKey(keyString) {
  // Use SubtleCrypto for browser-based key derivation
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    return window.crypto.subtle
      .importKey('raw', new TextEncoder().encode(keyString), 'PBKDF2', false, [
        'deriveBits',
      ])
      .then((key) =>
        window.crypto.subtle.deriveBits('PBKDF2', key, 256, {
          name: 'PBKDF2',
          salt: new Uint8Array(16),
          iterations: 100000,
          hash: 'SHA-256',
        })
      )
      .then((bits) => new Uint8Array(bits));
  }
  
  // Fallback: use Buffer.from for Node.js environment (shouldn't happen in browser)
  return Buffer.from(keyString).slice(0, 32);
}

async function encryptData(data, key) {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoder = new TextEncoder();
    const jsonString = JSON.stringify(data);
    const iv = window.crypto.getRandomValues(new Uint8Array(16));
    
    const derivedKey = await deriveEncryptionKey(key);
    const cryptoKey = await window.crypto.subtle.importKey(
      'raw',
      derivedKey,
      'AES-GCM',
      false,
      ['encrypt']
    );
    
    const encrypted = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      cryptoKey,
      encoder.encode(jsonString)
    );
    
    const ivHex = Array.from(iv).map((b) => b.toString(16).padStart(2, '0')).join('');
    const encryptedHex = Array.from(new Uint8Array(encrypted))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    
    // Note: In browser GCM, the tag is included in the ciphertext
    return `${ivHex}:${encryptedHex}`;
  }
  
  throw new Error('Web Crypto API not available');
}

async function decryptData(encrypted, key) {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const [ivHex, encryptedHex] = encrypted.split(':');
    
    if (!ivHex || !encryptedHex) {
      throw new Error('Invalid encrypted format');
    }
    
    const iv = new Uint8Array(
      ivHex.match(/.{1,2}/g).map((byte) => parseInt(byte, 16))
    );
    const encryptedData = new Uint8Array(
      encryptedHex.match(/.{1,2}/g).map((byte) => parseInt(byte, 16))
    );
    
    const derivedKey = await deriveEncryptionKey(key);
    const cryptoKey = await window.crypto.subtle.importKey(
      'raw',
      derivedKey,
      'AES-GCM',
      false,
      ['decrypt']
    );
    
    const decrypted = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      cryptoKey,
      encryptedData
    );
    
    const decoder = new TextDecoder();
    return JSON.parse(decoder.decode(decrypted));
  }
  
  throw new Error('Web Crypto API not available');
}

/**
 * Setup axios interceptors for E2E encryption
 */
export async function setupE2EEncryption(axiosInstance, enableEncryption = true) {
  if (!enableEncryption) return;
  
  if (typeof window === 'undefined') return; // Skip on server side
  
  let encryptionKey = null;
  
  try {
    encryptionKey = await getEncryptionKey();
  } catch (error) {
    console.warn('E2E Encryption disabled: Could not fetch encryption key');
    return;
  }
  
  // Request interceptor - encrypt outgoing data
  axiosInstance.interceptors.request.use(
    async (config) => {
      if (
        config.data &&
        (config.method === 'post' || config.method === 'put' || config.method === 'patch')
      ) {
        try {
          const encrypted = await encryptData(config.data, encryptionKey);
          config.data = encrypted;
          config.headers['x-e2e-encrypted'] = 'true';
          config.headers['Content-Type'] = 'text/plain';
        } catch (error) {
          console.error('Error encrypting request:', error);
          // Continue without encryption if it fails
        }
      }
      
      return config;
    },
    (error) => Promise.reject(error)
  );
  
  // Response interceptor - decrypt incoming data
  axiosInstance.interceptors.response.use(
    async (response) => {
      if (response.headers['x-e2e-encrypted'] === 'true' && response.data) {
        try {
          const decrypted = await decryptData(response.data, encryptionKey);
          response.data = decrypted;
        } catch (error) {
          console.error('Error decrypting response:', error);
          // Continue with original data if decryption fails
        }
      }
      
      return response;
    },
    (error) => Promise.reject(error)
  );
}

export { encryptData, decryptData };

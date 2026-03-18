/**
 * Client-side E2E encryption utilities for fetch API
 * This can be used in "use client" components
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

async function deriveEncryptionKeyBrowser(keyString) {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Web Crypto API not available');
  }
  
  const encoder = new TextEncoder();
  const data = encoder.encode(keyString);
  
  const hash = await window.crypto.subtle.digest('SHA-256', data);
  return new Uint8Array(hash);
}

async function encryptData(data, key) {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Web Crypto API not available');
  }
  
  const encoder = new TextEncoder();
  const jsonString = JSON.stringify(data);
  
  const iv = window.crypto.getRandomValues(new Uint8Array(16));
  const derivedKey = await deriveEncryptionKeyBrowser(key);
  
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
  
  return `${ivHex}:${encryptedHex}`;
}

async function decryptData(encrypted, key) {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Web Crypto API not available');
  }
  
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
  
  const derivedKey = await deriveEncryptionKeyBrowser(key);
  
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

/**
 * Encrypted fetch wrapper
 * Usage: const data = await encryptedFetch('/api/tasks', { method: 'POST', body: {...} });
 */
export async function encryptedFetch(
  url,
  options = {},
  enableEncryption = true
) {
  if (!enableEncryption) {
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  }
  
  if (typeof window === 'undefined') {
    // Server-side, use regular fetch
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  }
  
  let encryptionKey = null;
  
  try {
    encryptionKey = await getEncryptionKey();
  } catch (error) {
    console.warn('E2E Encryption disabled: Could not fetch encryption key');
    return fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  }
  
  let fetchOptions = { ...options };
  
  // Encrypt request body if present
  if (options.body && (options.method === 'POST' || options.method === 'PUT' || options.method === 'PATCH')) {
    try {
      const encryptedBody = await encryptData(options.body, encryptionKey);
      fetchOptions.body = encryptedBody;
      fetchOptions.headers = {
        ...options.headers,
        'x-e2e-encrypted': 'true',
        'Content-Type': 'text/plain',
      };
    } catch (error) {
      console.error('Error encrypting request:', error);
      // Fall back to unencrypted if encryption fails
    }
  } else {
    fetchOptions.headers = {
      ...options.headers,
      'x-e2e-encrypted': 'true',
      'Content-Type': 'application/json',
    };
  }
  
  const response = await fetch(url, fetchOptions);
  
  // Clone response to read headers
  const isEncrypted = response.headers.get('x-e2e-encrypted') === 'true';
  
  if (isEncrypted) {
    const encryptedText = await response.text();
    try {
      const decrypted = await decryptData(encryptedText, encryptionKey);
      
      // Create a new Response with decrypted data
      return new Response(JSON.stringify(decrypted), {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    } catch (error) {
      console.error('Error decrypting response:', error);
      // Return original response if decryption fails
      return response;
    }
  }
  
  return response;
}

export { encryptData, decryptData, getEncryptionKey };

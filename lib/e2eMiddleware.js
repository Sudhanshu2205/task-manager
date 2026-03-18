import { decryptE2E, encryptE2E } from './encryption';
import { NextResponse } from 'next/server';

/**
 * Middleware to decrypt incoming requests with e2e encryption header
 */
export async function decryptRequest(request) {
  const isEncrypted = request.headers.get('x-e2e-encrypted') === 'true';
  
  if (!isEncrypted) {
    return await request.json?.();
  }
  
  try {
    const body = await request.text();
    const decrypted = decryptE2E(body);
    return decrypted;
  } catch (error) {
    throw new Error(`Failed to decrypt request: ${error.message}`);
  }
}

/**
 * Encrypt response data when e2e encryption is requested
 */
export function encryptResponse(data, request) {
  const shouldEncrypt = request.headers.get('x-e2e-encrypted') === 'true';
  
  if (!shouldEncrypt) {
    return data;
  }
  
  return encryptE2E(data);
}

/**
 * Create encrypted JSON response
 */
export function createEncryptedResponse(data, request, options = {}) {
  const { status = 200 } = options;
  
  const isEncrypted = request.headers.get('x-e2e-encrypted') === 'true';
  
  if (isEncrypted) {
    const encryptedData = encryptE2E(data);
    return new NextResponse(encryptedData, {
      status,
      headers: {
        'Content-Type': 'text/plain',
        'x-e2e-encrypted': 'true',
      },
    });
  }
  
  return NextResponse.json(data, { status });
}

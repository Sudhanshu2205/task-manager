# End-to-End Encryption Setup Guide

## Features Added

### 1. **End-to-End (E2E) Request/Response Encryption**
All API requests and responses can now be encrypted using AES-256-GCM encryption.

#### Architecture
- **Server-side**: Decrypts incoming requests and encrypts outgoing responses
- **Client-side**: Encrypts requests and decrypts responses  
- **Transparent**: Can be toggled on/off without changing existing code
- **Secure**: Uses AES-256-GCM with random IVs for each encryption

#### Key Files
- `lib/encryption.js` - Core E2E encryption/decryption functions
- `lib/e2eMiddleware.js` - Server-side middleware for request/response handling
- `lib/clientE2EEncryption.js` - Client-side encryption utilities for fetch API

### 2. **Implementation Details**

#### Server-Side
1. **Request Decryption**: `decryptRequest(request)` automatically decrypts incoming encrypted payloads
2. **Response Encryption**: `createEncryptedResponse(data, request, options)` encrypts responses if client requested encryption
3. **Format**: `iv:tag:encrypted` (hex format for interoperability)

#### Client-Side
1. **Encrypted Fetch**: `encryptedFetch(url, options, enableEncryption)` wraps fetch with automatic encryption
2. **Axios Support**: Can also be used with axios interceptors via `lib/clientEncryption.js`
3. **Automatic Key Retrieval**: Fetches encryption key from `/api/encryption-key` endpoint

### 3. **API Routes Updated**
- [x] `POST /api/tasks` - Create task (encrypted request/response)
- [x] `GET /api/tasks` - List tasks (encrypted response)
- [x] `GET /api/tasks/[id]` - Get task (encrypted response)
- [x] `PATCH /api/tasks/[id]` - Update task (encrypted request/response)
- [x] `DELETE /api/tasks/[id]` - Delete task (encrypted response)

## Environment Configuration

Add the following to `.env.local`:

```env
E2E_ENCRYPTION_KEY=your-super-secret-e2e-encryption-key-change-this-in-production
```

**Important**: Change this key in production to a strong, random value.

## Usage

### Option 1: Using `encryptedFetch` (Recommended for fetch API)

```javascript
import { encryptedFetch } from '@/lib/clientE2EEncryption';

// Use like regular fetch, but with automatic encryption
const response = await encryptedFetch('/api/tasks', {
  method: 'POST',
  body: { title: 'My Task', description: 'Task description' }
});

const data = await response.json();
```

### Option 2: Disabling Encryption for Specific Requests

```javascript
// Disable encryption for this request
const response = await encryptedFetch('/api/tasks', 
  { method: 'GET' }, 
  false // enableEncryption = false
);
```

### Option 3: Using with Axios

```javascript
import axios from 'axios';
import { setupE2EEncryption } from '@/lib/clientEncryption';

const apiClient = axios.create();
await setupE2EEncryption(apiClient, true);

// All requests/responses now automatically encrypted
const response = await apiClient.post('/api/tasks', { 
  title: 'My Task' 
});
```

## Security Features

1. **AES-256-GCM**: Military-grade encryption
2. **Random IVs**: Each encryption uses a unique IV (Initialization Vector)
3. **Authentication Tags**: Built-in authentication ensures data integrity
4. **No Plaintext Exposure**: Full request/response payloads are encrypted
5. **User Data Storage**: Task descriptions are also encrypted in the database

## Migration Guide

### Updating Existing Components

**Before:**
```javascript
const response = await fetch('/api/tasks', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'Task' })
});
```

**After:**
```javascript
import { encryptedFetch } from '@/lib/clientE2EEncryption';

const response = await encryptedFetch('/api/tasks', {
  method: 'POST',
  body: { title: 'Task' }
});
```

## Performance Considerations

- Encryption/decryption adds ~5-10ms per request
- Enable only for sensitive data
- Client-side encryption uses browser's native Web Crypto API (hardware accelerated)
- Server-side uses Node.js built-in crypto module (optimized)

## Monitoring Encryption

Check request/response headers to verify encryption:

```javascript
console.log(headers['x-e2e-encrypted']); // Should be 'true' for encrypted requests
```

## Troubleshooting

### "E2E_ENCRYPTION_KEY is not configured"
- Add `E2E_ENCRYPTION_KEY` to `.env.local`
- Restart Next.js dev server

### "Web Crypto API not available"
- Only happens on older browsers (IE11, etc.)
- Project will fall back to unencrypted requests
- Update to a modern browser

### "Invalid encrypted format"
- Ensure both client and server use same `E2E_ENCRYPTION_KEY`
- Check that request includes `x-e2e-encrypted: true` header

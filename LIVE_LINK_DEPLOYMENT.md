# Task Manager - Live Link & Deployment Guide

## Quick Start: Share Your Project Live

### Option 1: Using ngrok (Easiest - Recommended)

#### Step 1: Install ngrok
```bash
npm install -g ngrok
```

#### Step 2: Start Next.js Dev Server
```bash
npm run dev
# App will run on http://localhost:3000
```

#### Step 3: Create Public Tunnel (in a new terminal)
```powershell
# Windows PowerShell
ngrok http 3000

# Or on Linux/Mac
ngrok http 3000
```

#### Step 4: Get Your Live Link
```
Forwarding                    https://xxxx-xxx-xxx-xxx.ngrok.io -> http://localhost:3000
```

**Share this URL**: `https://xxxx-xxx-xxx-xxx.ngrok.io`

### Option 2: Using Provided Script (Automated)

#### Windows:
```powershell
.\start-with-live-link.bat
```

#### Linux/Mac:
```bash
chmod +x start-with-live-link.sh
./start-with-live-link.sh
```

---

## Deployment Options

### Option 1: Deploy to Vercel (Recommended)

Vercel is the creator of Next.js and provides seamless deployment.

#### Steps:
1. Push your code to GitHub
2. Visit https://vercel.com/new
3. Import your repository
4. Add environment variables (`.env.local` settings)
5. Click "Deploy"

Your app will get a live URL like: `https://task-manager-xxxxx.vercel.app`

**Cost**: Free tier available

### Option 2: Deploy to Netlify

#### Steps:
1. Connect your GitHub repository to Netlify
2. Set build command: `npm run build`
3. Set publish directory: `.next`
4. Add environment variables
5. Deploy

**Cost**: Free tier available

### Option 3: Deploy to Railway

#### Steps:
1. Visit https://railway.app
2. Create new project from GitHub
3. Select your repository
4. Add environment variables
5. Deploy

**Cost**: $5/month credit, pay-as-you-go

### Option 4: Deploy to AWS/GCP/Azure

Advanced deployment options with full control.

---

## Environment Variables Required

Create `.env.local` with:

```env
# Database
MONGO_URI=mongodb://localhost:27017/taskmanager
# OR use MongoDB Atlas (cloud):
# MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/taskmanager

# Authentication
JWT_SECRET=your-super-secret-jwt-key-change-this

# Data Encryption
AES_SECRET=your32characterlongencryptionkey123

# End-to-End Encryption
E2E_ENCRYPTION_KEY=your-super-secret-e2e-encryption-key-change-this
```

**Important**: Change all secret keys in production!

---

## Database Setup

### Option 1: Local MongoDB (Development)
```bash
# Install MongoDB Community Edition
# https://docs.mongodb.com/manual/installation/

# On Windows (if using MongoDB Atlas), skip to Option 2
mongod  # Start MongoDB service
```

### Option 2: MongoDB Atlas Cloud (Recommended for Production)

1. Visit https://www.mongodb.com/cloud/atlas
2. Create free account
3. Create a cluster
4. Get connection string
5. Add connection string to `.env.local`:
   ```env
   MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/taskmanager
   ```

---

## Testing E2E Encryption

### Using curl:

```bash
# 1. Encrypt a payload locally
# Or use the browser console to encrypt with the client encryption

# 2. Send encrypted request
curl -X POST http://localhost:3000/api/tasks \
  -H "x-e2e-encrypted: true" \
  -H "Content-Type: text/plain" \
  -d "ENCRYPTED_DATA_HERE"
```

### In Browser Console:

```javascript
import { encryptedFetch } from '/lib/clientE2EEncryption.js';

// Create encrypted task
const response = await encryptedFetch('/api/tasks', {
  method: 'POST',
  body: { 
    title: 'Encrypted Task',
    description: 'This is encrypted end-to-end'
  }
});

const data = await response.json();
console.log(data);
```

---

## Sharing Features

### 1. Live Link (ngrok)
- **URL**: `https://xxxx-xxx-xxx-xxx.ngrok.io`
- **Duration**: 2 hours (free), unlimited (paid)
- **Bandwidth**: Up to 40 connections

### 2. Demo Access
Create demo accounts by signing up in the app

### 3. Features to Showcase
- [x] User Authentication (Login/Register)
- [x] Create, Read, Update, Delete Tasks
- [x] **NEW**: End-to-End Encryption (all data encrypted in transit)
- [x] Database encryption (task descriptions encrypted at rest)
- [x] Responsive UI with Tailwind CSS
- [x] Search and filter tasks

---

## Performance Tips

### For Production:
1. Use MongoDB Atlas (cloud) instead of local
2. Set `NODE_ENV=production`
3. Run `npm run build && npm start`
4. Use Vercel or similar for auto-scaling
5. Enable compression middleware
6. Add CDN for static assets
7. Set strong encryption keys

### For Development:
1. Use `npm run dev` for hot reload
2. Monitor network requests in browser dev tools
3. Check encryption headers: `x-e2e-encrypted`

---

## Troubleshooting

### "Cannot connect to MongoDB"
- Start MongoDB service: `mongod`
- Or use MongoDB Atlas connection string
- Check `.env.local` has correct MONGO_URI

### "ngrok not found"
```bash
npm install -g ngrok
```

### "Port 3000 already in use"
```powershell
# Windows - Kill process using port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -i :3000
kill -9 <PID>
```

### "E2E encryption not working"
- Check `E2E_ENCRYPTION_KEY` is set in `.env.local`
- Restart Next.js dev server
- Clear browser cache
- Check browser console for errors

---

## Next Steps

1. [x] Encryption implemented
2. [x] Live link ready
3. [ ] Consider adding:
   - Email notifications
   - Task collaboration
   - File attachments
   - Mobile app

---

## Support & Resources

- **Next.js Docs**: https://nextjs.org/docs
- **Vercel Deploy**: https://vercel.com/docs
- **MongoDB**: https://docs.mongodb.com
- **ngrok**: https://ngrok.com/docs

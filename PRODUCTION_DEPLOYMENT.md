# Production Deployment Guide

This guide walks you through deploying your application with the backend service approach for production-ready Google Drive uploads.

## 🏗️ Architecture Overview

```
Frontend (Netlify/Vercel) → Backend Service (Railway/Render) → Google Drive API
```

## 📋 Prerequisites

1. Google Service Account created and configured
2. Google Drive folder shared with service account
3. Service account JSON key file downloaded

## 🚀 Step 1: Deploy Backend Service

### Option A: Railway (Recommended)

1. **Create Railway Account**: Go to [Railway.app](https://railway.app)

2. **Connect Repository**:
   - Click "New Project"
   - Connect your GitHub repository
   - Select "Deploy from GitHub repo"

3. **Configure Build Settings**:
   - Root directory: `backend`
   - Build command: `npm install`
   - Start command: `npm start`

4. **Set Environment Variables** in Railway dashboard:
   ```env
   GOOGLE_PROJECT_ID=excel-observer-generator
   GOOGLE_PRIVATE_KEY_ID=your_private_key_id
   GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour private key\n-----END PRIVATE KEY-----\n"
   GOOGLE_CLIENT_EMAIL=drive-uploader@excel-observer-generator.iam.gserviceaccount.com
   GOOGLE_CLIENT_ID=your_client_id
   FRONTEND_URL=https://your-frontend-app.netlify.app
   PORT=3001
   ```

5. **Deploy**: Railway will automatically deploy your backend

6. **Note Backend URL**: Copy the generated URL (e.g., `https://your-app.railway.app`)

### Option B: Render

1. **Create Render Account**: Go to [Render.com](https://render.com)

2. **Create Web Service**:
   - Connect your GitHub repository
   - Root directory: `backend`
   - Build command: `npm install`
   - Start command: `npm start`

3. **Set Environment Variables** in Render dashboard (same as Railway)

4. **Deploy**: Render will build and deploy your service

## 🚀 Step 2: Deploy Frontend

### Option A: Netlify

1. **Connect Repository**:
   - Go to [Netlify.com](https://netlify.com)
   - Click "New site from Git"
   - Select your repository

2. **Configure Build Settings**:
   - Build command: `npm run build`
   - Publish directory: `dist`

3. **Set Environment Variables** in Netlify dashboard:
   ```env
   VITE_USE_BACKEND=true
   VITE_BACKEND_URL=https://your-backend-service.railway.app
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Deploy**: Netlify will build and deploy your frontend

### Option B: Vercel

1. **Connect Repository**:
   - Go to [Vercel.com](https://vercel.com)
   - Import your repository

2. **Configure Project**:
   - Framework preset: Vite
   - Build command: `npm run build`
   - Output directory: `dist`

3. **Set Environment Variables** (same as Netlify)

4. **Deploy**: Vercel will build and deploy your frontend

## 🔧 Step 3: Backend Service Setup

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Create Environment File
```bash
cp env.example .env
# Edit .env with your service account credentials
```

### 3. Test Locally
```bash
npm run dev
```

### 4. Test Endpoints
```bash
# Health check
curl http://localhost:3001/api/health

# Auth test
curl http://localhost:3001/api/test-auth
```

## 🎯 Step 4: Frontend Configuration

### Development Environment (.env.local)
```env
VITE_USE_BACKEND=false
VITE_GOOGLE_ACCESS_TOKEN=your_dev_token
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Production Environment (Hosting Service)
```env
VITE_USE_BACKEND=true
VITE_BACKEND_URL=https://your-backend-service.railway.app
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## ✅ Step 5: Testing & Verification

### 1. Test Backend Service
- Visit: `https://your-backend-service.railway.app/api/health`
- Should return: `{"status":"OK","message":"Google Drive upload service running"}`

### 2. Test Authentication
- Visit: `https://your-backend-service.railway.app/api/test-auth`
- Should return: Service account authentication success

### 3. Test Frontend
- Visit your deployed frontend
- Upload a test image
- Verify it appears in Google Drive folder

## 🔒 Security Checklist

### Backend Security
- ✅ Service account credentials stored securely in environment variables
- ✅ CORS configured to only allow your frontend domain
- ✅ No sensitive data logged in production
- ✅ Environment variables never committed to git

### Frontend Security
- ✅ No sensitive credentials in frontend code
- ✅ Backend URL configurable via environment variables
- ✅ HTTPS enabled on all services
- ✅ Error messages don't expose sensitive information

## 🚨 Troubleshooting

### Backend Issues

**Service Account Authentication Failed**
```bash
# Check environment variables
echo $GOOGLE_CLIENT_EMAIL
echo $GOOGLE_PROJECT_ID

# Test with curl
curl -X GET https://your-backend.railway.app/api/test-auth
```

**Upload Failures**
```bash
# Check logs in Railway/Render dashboard
# Verify folder sharing in Google Drive
# Test with small file first
```

### Frontend Issues

**Cannot Connect to Backend**
```bash
# Check CORS settings in backend
# Verify VITE_BACKEND_URL is correct
# Check browser network tab for errors
```

**Environment Variables Not Loading**
```bash
# Restart development server after env changes
# Verify variables are prefixed with VITE_
# Check hosting service environment settings
```

## 📈 Monitoring & Maintenance

### Backend Monitoring
- Monitor Railway/Render logs for errors
- Set up uptime monitoring (UptimeRobot, etc.)
- Monitor Google Drive API quotas

### Frontend Monitoring
- Monitor upload success rates
- Set up error tracking (Sentry, LogRocket)
- Monitor user feedback

### Maintenance Tasks
- Service account key rotation (annually)
- Backend dependency updates
- Monitor storage usage in Google Drive

## 🎉 Go Live Checklist

Before going live:

- [ ] Backend service deployed and responding
- [ ] Service account authenticated successfully
- [ ] Frontend deployed with correct backend URL
- [ ] Test image upload works end-to-end
- [ ] Google Drive folder structure created correctly
- [ ] CORS configured for production domain
- [ ] Error handling working properly
- [ ] Monitoring tools configured
- [ ] Backup strategy in place (Supabase fallback)

## 🔄 Rollback Plan

If issues occur:

1. **Immediate**: Switch frontend to token-based mode
   ```env
   VITE_USE_BACKEND=false
   VITE_GOOGLE_ACCESS_TOKEN=backup_token
   ```

2. **Investigate**: Check backend logs and fix issues

3. **Re-enable**: Switch back to backend mode after fixes

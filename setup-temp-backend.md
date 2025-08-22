# 🚀 Quick Backend Setup

## Current Issue
Your frontend (port 8080) can't connect to backend (port 3001) because:
1. Backend isn't running
2. CORS was configured for wrong port (fixed now)
3. Backend needs environment configuration

## ⚡ Quick Fix Steps

### 1. Create Backend Environment File
Create `backend/.env` with this content:

```env
# Temporary Configuration - Will be replaced with service account
GOOGLE_PROJECT_ID=excel-observer-generator
GOOGLE_PRIVATE_KEY_ID=temp_key_id
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\ntemp_private_key\n-----END PRIVATE KEY-----\n"
GOOGLE_CLIENT_EMAIL=razin-35@excel-observer-generator.iam.gserviceaccount.com
GOOGLE_CLIENT_ID=temp_client_id

# Server Configuration
PORT=3001
NODE_ENV=development
FRONTEND_URL=http://localhost:8080
```

### 2. Install Backend Dependencies
```bash
cd backend
npm install
```

### 3. Start Backend Service
```bash
cd backend
npm run dev
```

### 4. Test Backend Health
Open in browser: http://localhost:3001/api/health

Should show: `{"status":"OK","message":"Google Drive upload service running"}`

### 5. Update Frontend Environment
Create/update your main `.env` file:

```env
# Backend Mode
VITE_USE_BACKEND=true
VITE_BACKEND_URL=http://localhost:3001

# Your Supabase config
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 6. Restart Frontend
```bash
npm run dev
```

## 🔧 Expected Results

After following these steps:
- ✅ Backend runs on http://localhost:3001
- ✅ Frontend connects to backend successfully
- ✅ CORS errors resolved
- ✅ Ready for service account configuration

## 📝 Next Steps

Once this basic setup works, we'll:
1. Get your actual service account JSON credentials
2. Replace the temp config with real credentials
3. Test actual Google Drive uploads

## 🎯 Commands Summary
```bash
# Terminal 1: Backend
cd backend
npm install
npm run dev

# Terminal 2: Frontend  
npm run dev

# Test: Visit http://localhost:3001/api/health
```

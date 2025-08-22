# 🚀 Netlify Functions Setup for Google Drive Uploads

This guide will help you set up **Netlify Functions** for secure, automatic Google Drive uploads without exposing client secrets in your frontend.

## 🎯 **What We're Building**

✅ **Netlify Functions** = serverless backend built into Netlify  
✅ **Secure token refresh** using Google Client Secret  
✅ **Direct file uploads** to Google Drive  
✅ **No separate backend server** needed  
✅ **Production-ready** solution  

---

## 📋 **Prerequisites**

1. **Google Cloud Project** with Drive API enabled
2. **OAuth 2.0 Credentials** (Client ID + Client Secret)
3. **Refresh Token** from Google OAuth Playground
4. **Netlify Account** for deployment

---

## 🔧 **Step 1: Get Google OAuth Credentials**

### 1.1 Google Cloud Console Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. **Enable Google Drive API**:
   - APIs & Services → Library
   - Search "Google Drive API" → Enable

### 1.2 Create OAuth 2.0 Credentials

1. **APIs & Services → Credentials**
2. **Create Credentials → OAuth 2.0 Client IDs**
3. **Application Type**: Web application
4. **Authorized JavaScript origins**:
   ```
   http://localhost:8080
   https://your-netlify-site.netlify.app
   ```
5. **Authorized redirect URIs**:
   ```
   https://developers.google.com/oauthplayground
   ```
6. **Save** and download the JSON file

### 1.3 Get Refresh Token

1. Go to [Google OAuth 2.0 Playground](https://developers.google.com/oauthplayground)
2. **Settings (gear icon)** → Check "Use your own OAuth credentials"
3. Enter your **Client ID** and **Client Secret**
4. **Step 1**: Select scope `https://www.googleapis.com/auth/drive`
5. **Authorize APIs** → Sign in with `razinasifshaikh@mitacsc.edu.in`
6. **Step 2**: Exchange authorization code for tokens
7. **Copy the Refresh Token** (you'll need this!)

---

## 🏗️ **Step 2: Deploy to Netlify**

### 2.1 Deploy Your Site

1. **Connect your GitHub repo** to Netlify
2. **Build settings**:
   - Build command: `npm run build`
   - Publish directory: `dist`
3. **Deploy site**

### 2.2 Configure Environment Variables

In **Netlify Dashboard → Site → Site Settings → Environment Variables**, add:

```bash
# Google OAuth Configuration
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=your_client_secret_here
GOOGLE_REFRESH_TOKEN=your_refresh_token_here
```

### 2.3 Update Frontend Environment

In your local `.env` file:

```bash
# Enable Netlify Functions
VITE_USE_NETLIFY_FUNCTIONS=true
```

---

## 🧪 **Step 3: Test the Setup**

### 3.1 Local Development

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Run local development with functions
netlify dev
```

Your site will run at `http://localhost:8888` with Netlify Functions enabled.

### 3.2 Test Endpoints

**Test Token Refresh**:
```
http://localhost:8888/.netlify/functions/refreshToken
```

Should return:
```json
{
  "success": true,
  "access_token": "ya29.a0...",
  "expires_in": 3599
}
```

### 3.3 Test File Upload

1. Upload an image in your app
2. Check browser console for logs
3. Verify file appears in Google Drive under:
   ```
   ObserverGenerator_Projects/Project_xxx/Before_Photos/
   ```

---

## 📁 **Step 4: File Structure**

Your project should have:

```
project/
├── netlify/
│   └── functions/
│       ├── package.json
│       ├── refreshToken.js
│       └── uploadToDrive.js
├── src/
│   ├── utils/
│   │   └── netlifyGoogleDriveManager.ts
│   └── config/
│       └── googleDriveConfig.ts
├── .env
└── netlify.toml (optional)
```

---

## 🔧 **Step 5: Netlify Configuration (Optional)**

Create `netlify.toml` in your project root:

```toml
[build]
  command = "npm run build"
  functions = "netlify/functions"
  publish = "dist"

[functions]
  node_bundler = "nft"

[[redirects]]
  from = "/api/*"
  to = "/.netlify/functions/:splat"
  status = 200
```

---

## 🚀 **Step 6: Production Deployment**

### 6.1 Update Frontend

In your production `.env`:

```bash
VITE_USE_NETLIFY_FUNCTIONS=true
```

### 6.2 Deploy

```bash
git add .
git commit -m "Add Netlify Functions for Google Drive"
git push origin main
```

Netlify will automatically deploy your site with functions!

---

## 🔍 **Troubleshooting**

### Issue: "Functions not working locally"

**Solution**: Use `netlify dev` instead of `npm run dev`

### Issue: "CORS errors"

**Solution**: Netlify Functions automatically handle CORS. Make sure you're calling `/.netlify/functions/functionName`

### Issue: "Token refresh fails"

**Solution**: 
1. Check environment variables in Netlify Dashboard
2. Verify Client Secret is correct
3. Make sure refresh token hasn't expired

### Issue: "File upload fails"

**Solution**:
1. Check browser network tab for errors
2. Verify Google Drive API is enabled
3. Make sure target email has space in Drive

---

## 📊 **Benefits of This Approach**

✅ **No separate backend** to maintain  
✅ **Secure** - Client secrets stay server-side  
✅ **Scalable** - Netlify handles serverless scaling  
✅ **Cost-effective** - No additional hosting costs  
✅ **Automatic token refresh** - Never expires  
✅ **Production-ready** - Used by thousands of apps  

---

## 🎉 **Success Criteria**

When everything is working, you should see:

1. **Frontend logs**:
   ```
   ✅ Netlify Google Drive service ready
   📤 Uploading via Netlify: filename.jpg
   ✅ File uploaded successfully via Netlify
   ```

2. **Files in Google Drive**: `ObserverGenerator_Projects/Project_xxx/Before_Photos/`

3. **No errors** in browser console

---

## 🆘 **Need Help?**

If you encounter issues:

1. Check **Netlify Function logs** in dashboard
2. Verify **environment variables** are set correctly
3. Test **OAuth credentials** in Google OAuth Playground
4. Make sure **Google Drive API quota** isn't exceeded

This setup provides a robust, production-ready solution for Google Drive uploads! 🚀

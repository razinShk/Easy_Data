# 🔑 Fix Token Error - Get New Access Token

## ❌ Current Issue
Your Google Drive access token has **expired** (401 error). Access tokens typically expire after 1 hour.

## ✅ Quick Fix - Get New Token

### **Option 1: OAuth 2.0 Playground (Recommended)**

1. **Go to [Google OAuth 2.0 Playground](https://developers.google.com/oauthplayground)**

2. **Configure Settings** (click gear icon ⚙️):
   - Check "Use your own OAuth credentials"
   - **Client ID**: `YOUR_GOOGLE_CLIENT_ID`
   - **Client Secret**: `YOUR_GOOGLE_CLIENT_SECRET`

3. **Select Scopes**:
   - Expand "Drive API v3"
   - Check: `https://www.googleapis.com/auth/drive.file`
   - Click "Authorize APIs"

4. **Sign In**:
   - **Important**: Sign in with `razinasifshaikh@mitacsc.edu.in` (new email)
   - Grant permissions

5. **Get Token**:
   - Click "Exchange authorization code for tokens"
   - Copy the **Access Token**

6. **Update Environment**:
   ```env
   VITE_GOOGLE_ACCESS_TOKEN=your_new_token_here
   ```

7. **Restart App**:
   ```bash
   npm run dev
   ```

### **Option 2: Direct Authorization URL**

Use this direct link (sign in with `razinasifshaikh@mitacsc.edu.in`):

```
https://accounts.google.com/o/oauth2/auth?client_id=YOUR_GOOGLE_CLIENT_ID&redirect_uri=urn:ietf:wg:oauth:2.0:oob&scope=https://www.googleapis.com/auth/drive.file&response_type=code&access_type=offline&login_hint=your-email@domain.com
```

Then exchange the code for a token using curl or Postman.

## 🎯 **Important Notes**

### **Email Change Impact:**
- ✅ **Code Updated**: All references changed to `razinasifshaikh@mitacsc.edu.in`
- ⚠️ **Drive Access**: You need to ensure the new email account has a Google Drive
- 🔄 **Folder Sharing**: Any existing shared folders need to be reshared with new email

### **Token Management:**
- 🕐 **Expiration**: Access tokens expire every 1 hour
- 🔄 **Refresh**: You'll need to get new tokens periodically
- 🏭 **Production**: Use the backend service approach for permanent solution

## 🚀 **Production Solution**

To avoid token expiration issues, set up the backend service:

```bash
# Setup backend (permanent solution)
npm run setup-backend

# Configure with service account (never expires)
cd backend
cp env.example .env
# Edit .env with service account credentials

# Switch to backend mode
# Edit main .env:
VITE_USE_BACKEND=true
VITE_BACKEND_URL=http://localhost:3001
```

## 🔧 **Quick Test After Token Update**

```bash
# 1. Update token in .env
VITE_GOOGLE_ACCESS_TOKEN=your_new_token

# 2. Restart app
npm run dev

# 3. Test upload
# Upload an image and check it appears in Google Drive
```

## ⚠️ **Common Issues**

### **Wrong Email Domain:**
- Old: `razzinasifshaikh3133@gmail.com` ❌
- New: `razinasifshaikh@mitacsc.edu.in` ✅

### **Token Still Invalid:**
- Clear browser cache
- Try incognito mode
- Verify the email has Google Drive access
- Check Google Cloud Console OAuth settings

### **Folder Access:**
- The new email account needs to own or have access to the target Google Drive folder
- You may need to share folders from the old account to the new account

## 📞 **Need Help?**

If you continue having issues:
1. Check browser console for detailed error messages
2. Verify the new email account works with Google Drive
3. Consider setting up the backend service for a permanent solution

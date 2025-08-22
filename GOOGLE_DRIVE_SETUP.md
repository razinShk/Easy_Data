# Google Drive Setup Guide

## Overview
This guide walks you through setting up Google Drive integration for photo storage. The application uses **Google Identity Services (GIS)** for modern, secure authentication.

## Prerequisites
- Google account
- Google Cloud Console access
- Development environment running

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "New Project" or select existing project
3. Enter project name (e.g., "Excel Observer Generator")
4. Click "Create"

## Step 2: Enable Required APIs

1. In Google Cloud Console, go to **APIs & Services > Library**
2. Search for and enable these APIs:
   - **Google Drive API** (Required for file storage)
   - **Google+ API** (Required for user information)

### Verify API Status:
- Go to **APIs & Services > Enabled APIs**
- Confirm both APIs are listed and enabled

## Step 3: Create OAuth 2.0 Credentials

### Create OAuth 2.0 Client ID:
1. Go to **APIs & Services > Credentials**
2. Click **"+ CREATE CREDENTIALS"**
3. Select **"OAuth 2.0 Client IDs"**
4. Choose **"Web application"** as application type
5. Enter name: "Excel Observer Web Client"

### Configure JavaScript Origins:
Add these **Authorized JavaScript origins**:
```
http://localhost:8080
http://localhost:8081
http://localhost:8082
```
*Note: Add your production domain when deploying*

### Important: 
- **Do NOT add redirect URIs** - Modern Google Identity Services doesn't require them
- Save the Client ID - you'll need it for environment variables

## Step 4: Create API Key

1. In **APIs & Services > Credentials**
2. Click **"+ CREATE CREDENTIALS"**
3. Select **"API Key"**
4. **Restrict the API key** (Recommended):
   - Click "Restrict Key"
   - Under "API restrictions", select "Restrict key"
   - Choose "Google Drive API"
   - Save

## Step 5: Configure Environment Variables

Create a `.env` file in your project root with:

```env
# Google Drive Integration (Modern GIS)
VITE_GOOGLE_CLIENT_ID=your_client_id_here.apps.googleusercontent.com
VITE_GOOGLE_API_KEY=your_api_key_here

# Your existing Supabase configuration
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Where to find your credentials:
- **Client ID**: In Google Cloud Console > APIs & Services > Credentials
- **API Key**: In the same credentials page

## Step 6: Test the Integration

1. **Restart your development server**:
   ```bash
   npm run dev
   ```

2. **Open the application** in your browser

3. **Look for Google Drive status**:
   - Navigate to the data entry page
   - Check the Storage & Google Drive section
   - Should see "Connect Drive" button

4. **Test authentication**:
   - Click "Connect Drive" 
   - Google sign-in popup should appear
   - After signing in, status should show connected

## Step 7: Verify File Upload

1. **Upload a test photo**:
   - Add a new entry in the data entry form
   - Upload a before or after photo
   - Should see "Upload Successful" message

2. **Check Google Drive**:
   - Go to [drive.google.com](https://drive.google.com)
   - Look for "Project_[ID]" folder
   - Verify photo is uploaded in appropriate subfolder

## Modern Authentication Benefits

### Google Identity Services (GIS) Advantages:
- ✅ **Better Security**: Modern OAuth 2.0 flow
- ✅ **CSP Friendly**: Works with Content Security Policies
- ✅ **Future Proof**: Google's latest authentication standard
- ✅ **Better UX**: Streamlined sign-in experience
- ✅ **No Auth2 Deprecation**: Avoids deprecated GAPI auth2

### What's Different from Legacy GAPI:
- Uses `accounts.google.com/gsi/client` instead of old auth2
- Token-based authentication instead of session-based
- Better popup handling and error management
- Automatic fallback to Supabase when needed

## Folder Structure Created

When you upload photos, Google Drive will automatically create:

```
Google Drive/
└── Project_{PROJECT_ID}/
    ├── Before_Photos/
    │   └── before-{timestamp}.jpg
    └── After_Photos/
        └── after-{timestamp}.jpg
```

## Security & Permissions

### Minimal Permissions:
- **Scope**: `https://www.googleapis.com/auth/drive.file`
- **Access**: Only files created by this application
- **No Access**: To existing Drive files or other apps' files

### File Permissions:
- Files are automatically set to "public" for easy viewing
- Only files uploaded by the app are accessible
- Users can revoke access anytime in Google Account settings

## Troubleshooting

### Common Issues:

#### 1. "Drive Not Configured" Error
**Solution**: Check `.env` file has correct credentials

#### 2. "Sign-in Failed" 
**Solution**: 
- Verify authorized JavaScript origins in Google Cloud Console
- Clear browser cache
- Try incognito mode

#### 3. "Upload Failed"
**Solution**: 
- Check Google Drive API is enabled
- Verify API key restrictions
- Check network connectivity

#### 4. Popup Blocked
**Solution**:
- Allow popups for your domain
- Use "Connect Drive" button again

### Debug Console Messages:
- ✅ `"Google Drive API initialized successfully with GIS"`
- ⚠️ `"Google Drive not configured"`
- ❌ `"Sign-in error"`
- ℹ️ `"Falling back to Supabase"`

## Fallback Behavior

### Automatic Fallback:
- **When**: Google Drive unavailable or authentication fails
- **To**: Supabase storage (existing setup)
- **User Impact**: Seamless - photos still upload and display
- **Manual Toggle**: Users can switch between storage providers

## Production Deployment

### Before Going Live:

1. **Update OAuth Origins**:
   - Add your production domain to authorized JavaScript origins
   - Remove localhost URLs in production

2. **Verify CSP**:
   - Production CSP automatically includes Google domains
   - No additional configuration needed

3. **Test Authentication**:
   - Verify sign-in works on production domain
   - Test photo upload and retrieval

### Environment Variables for Production:
```env
# Same credentials work for both development and production
VITE_GOOGLE_CLIENT_ID=your_client_id_here.apps.googleusercontent.com
VITE_GOOGLE_API_KEY=your_api_key_here
```

## Support

### If You Need Help:
1. Check browser console for error messages
2. Verify all setup steps completed
3. Test with different browser/network
4. Ensure Google account has Drive access
5. Check troubleshooting guide: `TROUBLESHOOTING.md`

### Common Success Indicators:
- ✅ No console errors on page load
- ✅ "Connect Drive" button visible
- ✅ Sign-in popup works
- ✅ Photos upload successfully
- ✅ Folder structure created in Google Drive

---

**Note**: Google Drive integration is optional. The application works perfectly with Supabase storage if you prefer not to set up Google Drive integration. 

# Google Drive Service Account Setup for Automatic Connection

This guide shows how to set up **automatic connection** to `razinasifshaikh@mitacsc.edu.in` without requiring manual sign-in.

## 🔧 **Step 1: Create Service Account**

1. **Go to Google Cloud Console**: https://console.cloud.google.com/
2. **Create or Select Project**:
   - Create new project: "ObserverGenerator"
   - Or select existing project
3. **Enable Google Drive API**:
   - Go to "APIs & Services" → "Library"
   - Search for "Google Drive API"
   - Click "Enable"
4. **Create Service Account**:
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "Service Account"
   - Name: `ObserverGenerator Service`
   - Description: `Service account for automatic Google Drive access`
   - Click "Create and Continue"
5. **Download JSON Key**:
   - After creating, click on the service account
   - Go to "Keys" tab
   - Click "Add Key" → "Create New Key"
   - Choose "JSON" format
   - Download the file (keep it secure!)

## 📁 **Step 2: Share Drive Folder**

1. **From `razinasifshaikh@mitacsc.edu.in` account**:
   - Create a folder named: `ObserverGenerator_Projects`
   - Right-click → "Share"
   - Add the service account email (from JSON file)
   - Set permission to "Editor"
   - Click "Send"

## 🔑 **Step 3: Environment Variables**

### **For Local Development (.env file):**

```bash
# Service Account Configuration (for automatic connection)
VITE_GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
VITE_GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----"
VITE_GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY_ID=your_private_key_id
VITE_GOOGLE_PROJECT_ID=your-project-id

# OAuth Fallback (optional, for manual connection)
VITE_GOOGLE_CLIENT_ID=your_oauth_client_id.apps.googleusercontent.com
VITE_GOOGLE_API_KEY=your_api_key
```

### **For Netlify Deployment:**

Add these in Netlify Dashboard → Site Settings → Environment Variables:

```bash
VITE_GOOGLE_SERVICE_ACCOUNT_EMAIL
VITE_GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
VITE_GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY_ID
VITE_GOOGLE_PROJECT_ID
```

## 📋 **Step 4: Extract Values from JSON**

From your downloaded service account JSON file, extract these values:

```json
{
  "type": "service_account",
  "project_id": "your-project-id",                    ← VITE_GOOGLE_PROJECT_ID
  "private_key_id": "key-id-here",                    ← VITE_GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY_ID
  "private_key": "-----BEGIN PRIVATE KEY-----...",   ← VITE_GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY
  "client_email": "service@project.iam.gserviceaccount.com", ← VITE_GOOGLE_SERVICE_ACCOUNT_EMAIL
  "client_id": "...",
  "auth_uri": "...",
  "token_uri": "...",
  "auth_provider_x509_cert_url": "...",
  "client_x509_cert_url": "..."
}
```

⚠️ **Important**: Keep the `\n` characters in the private key when copying to environment variables.

## ✅ **Step 5: Verify Setup**

1. **Start your application**
2. **Check console logs** for:
   ```
   Initializing Google Drive with automatic connection...
   Auto-connected to Google Drive as razinasifshaikh@mitacsc.edu.in
   ```
3. **Upload a photo** - it should automatically go to Google Drive
4. **Check the shared folder** in `razinasifshaikh@mitacsc.edu.in` account

## 🔄 **How It Works**

- **Automatic Connection**: App connects to Google Drive without user interaction
- **Target Account**: All photos go to `razinasifshaikh@mitacsc.edu.in`
- **Folder Structure**: `ObserverGenerator_Projects/Project_{ID}/Before_Photos|After_Photos/`
- **Fallback**: If service account fails, app falls back to Supabase storage
- **Security**: Service account credentials are securely managed

## 🛠️ **Troubleshooting**

### **Connection Failed**
- Check if service account email is correct
- Verify the shared folder has proper permissions
- Ensure private key format is correct (with `\n` characters)

### **Permission Denied**
- Make sure the folder is shared with "Editor" permissions
- Check if the service account has access to the Google Drive API

### **Environment Variables**
- Verify all required variables are set
- Check for typos in variable names
- Ensure private key includes the full PEM format

## 🎯 **Benefits**

- ✅ **No Manual Sign-In**: Completely automated
- ✅ **Always Connected**: No session expiration issues  
- ✅ **Centralized Storage**: All photos in one account
- ✅ **Secure**: Service account has limited permissions
- ✅ **Reliable**: Automatic fallback to Supabase if needed

Your app will now automatically connect to `razinasifshaikh@mitacsc.edu.in` and store all project photos there! 
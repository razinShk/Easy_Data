# Automatic Google Drive Upload Setup

This guide explains how to set up automatic uploads to Google Drive without requiring users to log in.

## Overview

The system has been modified to automatically upload images to `razinasifshaikh@mitacsc.edu.in` without requiring any user authentication. Users can upload images and they will be automatically saved to the specified Google Drive account.

## Setup Instructions

### Method 1: Backend Service Account (Production Ready) 🏆

This is the **recommended production approach** using a backend service with service account authentication.

#### **🚀 Quick Setup**:
```bash
# 1. Setup backend automatically
npm run setup-backend

# 2. Configure environment
cp env.example .env
# Edit .env with your settings

# 3. Start backend service
cd backend && npm run dev

# 4. Start frontend (in another terminal)
npm run dev
```

#### **📋 Detailed Steps**:

1. **Create Google Service Account**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Project: `excel-observer-generator` 
   - **IAM & Admin → Service Accounts**
   - **CREATE SERVICE ACCOUNT**: `drive-uploader`
   - Grant role: **Editor**

2. **Download Service Account JSON Key**:
   - Click on service account → **Keys** tab
   - **ADD KEY → Create new key → JSON**
   - Save the file securely

3. **Share Google Drive Folder**:
   - Sign in as `razinasifshaikh@mitacsc.edu.in`
   - Share target folder with: `drive-uploader@excel-observer-generator.iam.gserviceaccount.com`
   - Permission: **Editor**

4. **Configure Backend** (`backend/.env`):
   ```env
   GOOGLE_PROJECT_ID=excel-observer-generator
   GOOGLE_PRIVATE_KEY_ID=from_json_file
   GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   GOOGLE_CLIENT_EMAIL=drive-uploader@excel-observer-generator.iam.gserviceaccount.com
   GOOGLE_CLIENT_ID=from_json_file
   FRONTEND_URL=http://localhost:5173
   ```

5. **Configure Frontend** (`.env`):
   ```env
   VITE_USE_BACKEND=true
   VITE_BACKEND_URL=http://localhost:3001
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

6. **Start Services**:
   ```bash
   # Terminal 1: Backend
   cd backend && npm run dev
   
   # Terminal 2: Frontend  
   npm run dev
   ```

7. **Test Setup**:
   - Backend health: http://localhost:3001/api/health
   - Upload test image in your app

### Method 2: Using Access Token (For testing only)

If you need a more permanent solution, you can set up a Google Service Account:

1. **Create Service Account**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing
   - Enable Google Drive API
   - Go to "Credentials" > "Create Credentials" > "Service Account"
   - Download the JSON key file

2. **Share Drive Folder**:
   - Share the target folder in `razzinasifshaikh3133@gmail.com` with the service account email
   - Give "Editor" permissions

3. **Configure Environment**:
   ```env
   VITE_GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
   VITE_GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour private key here\n-----END PRIVATE KEY-----\n"
   VITE_GOOGLE_PROJECT_ID=your-project-id
   ```

## How It Works

1. **User uploads image**: User selects before/after photos through the interface
2. **Automatic processing**: Images are automatically uploaded to Google Drive
3. **Folder organization**: Images are saved in organized folders:
   ```
   ObserverGenerator_Projects/
   └── Project_{PROJECT_ID}/
       ├── Before_Photos/
       └── After_Photos/
   ```
4. **No authentication required**: Users don't need to sign in or authenticate

## Features

- ✅ **Automatic uploads** - No user login required
- ✅ **Organized storage** - Automatic folder structure
- ✅ **Fallback system** - Falls back to Supabase if Google Drive fails
- ✅ **Public URLs** - Uploaded images get shareable links
- ✅ **Error handling** - Graceful error handling with notifications

## Troubleshooting

### "Google Drive not configured" error
- Make sure you've added the `VITE_GOOGLE_ACCESS_TOKEN` to your `.env` file
- Restart the development server after adding environment variables

### "Upload failed" error
- Check if the access token is valid (they expire after 1 hour by default)
- Verify the token has the correct Drive permissions
- Check browser console for detailed error messages

### Token expires frequently
- Consider using the Service Account method for longer-lasting authentication
- Set up a backend service to handle token refresh automatically

## Security Notes

- Access tokens expire after 1 hour for security
- Service account keys should be kept secure and not committed to version control
- Consider using a backend service for production deployments
- The system automatically falls back to Supabase storage if Google Drive is unavailable

## Testing

1. Create a new project in the application
2. Upload a before/after image
3. Check that the image appears in the Google Drive account
4. Verify the folder structure is created correctly
5. Confirm the image links work properly

# Google Drive Upload Backend Service

This is a Node.js backend service that handles file uploads to Google Drive using a Service Account.

## Features

- ✅ Service Account authentication (no token expiration)
- ✅ Automatic folder structure creation
- ✅ File upload with public sharing
- ✅ CORS enabled for frontend integration
- ✅ Error handling and logging
- ✅ Health check endpoints

## Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

```bash
# Copy the example environment file
cp env.example .env

# Edit .env with your service account credentials
nano .env
```

### 3. Add Service Account Credentials

Get your service account credentials from Google Cloud Console:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Navigate to IAM & Admin → Service Accounts
3. Create a new service account named `drive-uploader`
4. Download the JSON key file
5. Extract the values and add them to your `.env` file

### 4. Share Google Drive Folder

1. Sign in to Google Drive as `razzinasifshaikh3133@gmail.com`
2. Create a folder or use existing folder for uploads
3. Share the folder with your service account email
4. Give "Editor" permissions

### 5. Start the Service

```bash
# Development
npm run dev

# Production
npm start
```

## API Endpoints

### Health Check
```
GET /api/health
```

### Test Authentication
```
GET /api/test-auth
```

### Upload File
```
POST /api/drive/upload
Content-Type: multipart/form-data

Body:
- file: File to upload
- fileName: Name for the file
- projectId: Project identifier
- photoType: 'before' or 'after'
```

## Deployment

### Railway (Recommended)

1. Connect your GitHub repository to Railway
2. Add environment variables in Railway dashboard
3. Deploy automatically

### Render

1. Connect your GitHub repository to Render
2. Set build command: `cd backend && npm install`
3. Set start command: `cd backend && npm start`
4. Add environment variables

### Manual Deployment

```bash
# Build and start
npm install
npm start
```

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `GOOGLE_PROJECT_ID` | Google Cloud project ID | `excel-observer-generator` |
| `GOOGLE_PRIVATE_KEY_ID` | Service account private key ID | `abc123...` |
| `GOOGLE_PRIVATE_KEY` | Service account private key | `"-----BEGIN PRIVATE KEY-----\n..."` |
| `GOOGLE_CLIENT_EMAIL` | Service account email | `drive-uploader@...` |
| `GOOGLE_CLIENT_ID` | Service account client ID | `123456789...` |
| `PORT` | Server port | `3001` |
| `FRONTEND_URL` | Frontend URL for CORS | `https://your-app.netlify.app` |

## Troubleshooting

### Service Account Issues
- Ensure the service account has been shared with the target Google Drive folder
- Verify all environment variables are correctly set
- Check that the private key doesn't have extra quotes or formatting issues

### Upload Failures
- Check file size limits (10MB max)
- Verify CORS settings match your frontend URL
- Review server logs for detailed error messages

### Connection Issues
- Test the `/api/health` endpoint
- Try the `/api/test-auth` endpoint to verify service account setup

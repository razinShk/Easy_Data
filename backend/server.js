import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { google } from 'googleapis';
import dotenv from 'dotenv';
import { Readable } from 'stream';

// Load environment variables
dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors({
 origin: [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://localhost:8080',
  'http://localhost:8081',
  'http://localhost:3000',
  'http://localhost:5173'
 ],
 credentials: true
}));
app.use(express.json());

// Multer for file uploads
const upload = multer({
 storage: multer.memoryStorage(),
 limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// Service Account Authentication
let auth;
let drive;

try {
 auth = new google.auth.GoogleAuth({
  credentials: {
   type: "service_account",
   project_id: process.env.GOOGLE_PROJECT_ID,
   private_key_id: process.env.GOOGLE_PRIVATE_KEY_ID,
   private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
   client_email: process.env.GOOGLE_CLIENT_EMAIL,
   client_id: process.env.GOOGLE_CLIENT_ID,
   auth_uri: "https://accounts.google.com/o/oauth2/auth",
   token_uri: "https://oauth2.googleapis.com/token",
   auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs"
  },
  scopes: ['https://www.googleapis.com/auth/drive'],
  // Impersonate the target user to use their Drive quota
  subject: 'razinasifshaikh@mitacsc.edu.in',
 });

 drive = google.drive({ version: 'v3', auth });
 console.log('🔐 Google Drive API configured with service account:', process.env.GOOGLE_CLIENT_EMAIL);
 console.log('👤 Impersonating user: razinasifshaikh@mitacsc.edu.in');
} catch (error) {
 console.error('❌ Failed to configure Google Drive API:', error.message);
 console.error('Please check your service account credentials in .env file');
}

// Health check endpoint
app.get('/api/health', (req, res) => {
 res.json({
  status: 'OK',
  message: 'Google Drive upload service running',
  timestamp: new Date().toISOString()
 });
});

// Test authentication endpoint
app.get('/api/test-auth', async (req, res) => {
 try {
  const authClient = await auth.getClient();
  const response = await drive.about.get({ fields: 'user' });
  res.json({
   status: 'OK',
   message: 'Service account authenticated successfully',
   user: response.data.user
  });
 } catch (error) {
  console.error('Auth test failed:', error);
  res.status(500).json({
   status: 'ERROR',
   message: 'Service account authentication failed',
   error: error.message
  });
 }
});

// Test shared folder detection
app.get('/api/test-shared-folder', async (req, res) => {
 try {
  console.log('🔍 Testing shared folder detection...');
  const sharedFolderId = await findSharedRootFolder();

  res.json({
   success: true,
   sharedFolderId: sharedFolderId,
   envFolderId: process.env.SHARED_FOLDER_ID || null,
   message: sharedFolderId ? 'Shared folder found' : 'No shared folder found'
  });
 } catch (error) {
  res.status(500).json({
   success: false,
   error: error.message
  });
 }
});

// Upload endpoint
app.post('/api/drive/upload', upload.single('file'), async (req, res) => {
 try {
  const { fileName, projectId, photoType } = req.body;
  const file = req.file;

  if (!file) {
   return res.status(400).json({
    success: false,
    error: 'No file provided'
   });
  }

  if (!fileName || !projectId || !photoType) {
   return res.status(400).json({
    success: false,
    error: 'Missing required parameters: fileName, projectId, or photoType'
   });
  }

  console.log(`📤 Uploading file: ${fileName} for project: ${projectId}, type: ${photoType}`);

  // Create folder structure
  const folderId = await createProjectFolders(projectId, photoType);

  // Upload file to Google Drive
  const fileMetadata = {
   name: fileName,
   parents: [folderId],
  };

  // Convert buffer to readable stream for Google Drive API
  const bufferStream = new Readable();
  bufferStream.push(file.buffer);
  bufferStream.push(null); // End the stream

  const media = {
   mimeType: file.mimetype,
   body: bufferStream,
  };

  const uploadedFile = await drive.files.create({
   resource: fileMetadata,
   media: media,
   fields: 'id',
  });

  // Make file publicly viewable
  await drive.permissions.create({
   fileId: uploadedFile.data.id,
   resource: {
    role: 'reader',
    type: 'anyone',
   },
  });

  const viewUrl = `https://drive.google.com/file/d/${uploadedFile.data.id}/view`;

  console.log(`✅ File uploaded successfully: ${fileName}`);

  res.json({
   success: true,
   fileId: uploadedFile.data.id,
   viewUrl: viewUrl,
  });
 } catch (error) {
  console.error('❌ Upload error:', error);
  res.status(500).json({
   success: false,
   error: error.message,
  });
 }
});

// Helper function to create folder structure in user's drive
async function createProjectFolders(projectId, photoType) {
 console.log('🔍 Creating folder structure in user drive...');

 // Create main ObserverGenerator_Projects folder (or find existing)
 const mainFolderId = await findOrCreateFolder('ObserverGenerator_Projects');

 const projectFolderName = `Project_${projectId}`;
 const photoFolderName = photoType === 'before' ? 'Before_Photos' : 'After_Photos';

 try {
  // Find or create project folder in main folder
  let projectFolderId = await findOrCreateFolder(projectFolderName, mainFolderId);
  console.log(`📁 Project folder: ${projectFolderName} (ID: ${projectFolderId})`);

  // Find or create photo folder
  let photoFolderId = await findOrCreateFolder(photoFolderName, projectFolderId);
  console.log(`📁 Photo folder: ${photoFolderName} (ID: ${photoFolderId})`);

  return photoFolderId;
 } catch (error) {
  console.error('Error creating folder structure:', error);
  throw error;
 }
}

// Helper function to find shared root folder
async function findSharedRootFolder() {
 try {
  // Look for folders shared with this service account
  const response = await drive.files.list({
   q: "mimeType='application/vnd.google-apps.folder' and name='ObserverGenerator_Projects'",
   fields: 'files(id, name, owners)'
  });

  if (response.data.files && response.data.files.length > 0) {
   const sharedFolder = response.data.files[0];
   console.log(`📁 Found shared folder: ${sharedFolder.name} (ID: ${sharedFolder.id})`);
   // Make sure we return just the ID, not a URL
   return sharedFolder.id;
  }

  console.warn('⚠️ No shared folders found');
  console.warn('Please share a folder from razinasifshaikh@mitacsc.edu.in with:', process.env.GOOGLE_CLIENT_EMAIL);
  return null;
 } catch (error) {
  console.error('Error finding shared folders:', error);
  return null;
 }
}

// Helper function to find or create a folder
async function findOrCreateFolder(name, parentId = null) {
 try {
  console.log(`🔍 Looking for folder: ${name}, Parent ID: ${parentId}`);

  // Ensure parentId is a valid folder ID, not a URL
  if (parentId && parentId.includes('http')) {
   console.error('❌ Error: parentId appears to be a URL, not an ID:', parentId);
   throw new Error('Invalid parent ID format - expected folder ID, got URL');
  }

  // Search for existing folder
  const query = parentId
   ? `name='${name}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`
   : `name='${name}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;

  console.log(`🔍 Query: ${query}`);

  const response = await drive.files.list({
   q: query,
   fields: 'files(id, name)'
  });

  if (response.data.files && response.data.files.length > 0) {
   return response.data.files[0].id;
  }

  // Create new folder if not found
  const folderMetadata = {
   name: name,
   mimeType: 'application/vnd.google-apps.folder',
   parents: parentId ? [parentId] : undefined,
  };

  const folder = await drive.files.create({
   resource: folderMetadata,
   fields: 'id',
  });

  console.log(`📁 Created new folder: ${name} (ID: ${folder.data.id})`);

  return folder.data.id;
 } catch (error) {
  console.error(`Error with folder ${name}:`, error);
  throw error;
 }
}

// Error handling middleware
app.use((error, req, res, next) => {
 console.error('Server error:', error);
 res.status(500).json({
  success: false,
  error: 'Internal server error',
  message: error.message
 });
});

// Start server
app.listen(port, () => {
 console.log(`🚀 Google Drive upload service running on port ${port}`);
 console.log(`📋 Health check: http://localhost:${port}/api/health`);
 console.log(`🔐 Auth test: http://localhost:${port}/api/test-auth`);
});

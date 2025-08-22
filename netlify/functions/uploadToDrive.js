import { google } from 'googleapis';
import busboy from 'busboy';

export async function handler(event, context) {
 // CORS headers for browser requests
 const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
 };

 // Handle preflight requests
 if (event.httpMethod === 'OPTIONS') {
  return {
   statusCode: 200,
   headers,
   body: '',
  };
 }

 if (event.httpMethod !== 'POST') {
  return {
   statusCode: 405,
   headers,
   body: JSON.stringify({ error: 'Method not allowed' }),
  };
 }

 try {
  // Parse the multipart form data
  const { fields, files } = await parseMultipartForm(event);

  const { fileName, projectId, photoType, accessToken } = fields;
  const file = files.file;

  if (!file || !fileName || !projectId || !photoType || !accessToken) {
   return {
    statusCode: 400,
    headers,
    body: JSON.stringify({
     success: false,
     error: 'Missing required fields: file, fileName, projectId, photoType, accessToken'
    }),
   };
  }

  console.log(`📤 Uploading file: ${fileName} for project: ${projectId}, type: ${photoType}`);

  // Initialize Google Drive with the access token
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  const drive = google.drive({ version: 'v3', auth });

  // Create folder structure and upload file
  const photoFolderId = await createProjectFolders(drive, projectId, photoType);
  const uploadedFile = await uploadFile(drive, file, fileName, photoFolderId);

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

  return {
   statusCode: 200,
   headers,
   body: JSON.stringify({
    success: true,
    fileId: uploadedFile.data.id,
    fileName: fileName,
    viewUrl: viewUrl,
    driveUrl: `https://drive.google.com/file/d/${uploadedFile.data.id}/view`,
   }),
  };

 } catch (error) {
  console.error('❌ Upload error:', error);

  return {
   statusCode: 500,
   headers,
   body: JSON.stringify({
    success: false,
    error: error.message,
   }),
  };
 }
}

// Helper function to parse multipart form data
async function parseMultipartForm(event) {
 return new Promise((resolve, reject) => {
  const fields = {};
  const files = {};

  const bb = busboy({
   headers: {
    'content-type': event.headers['content-type'] || event.headers['Content-Type'],
   },
  });

  bb.on('field', (fieldname, val) => {
   fields[fieldname] = val;
  });

  bb.on('file', (fieldname, file, info) => {
   const chunks = [];
   file.on('data', (chunk) => chunks.push(chunk));
   file.on('end', () => {
    files[fieldname] = {
     buffer: Buffer.concat(chunks),
     filename: info.filename,
     mimetype: info.mimeType,
    };
   });
  });

  bb.on('close', () => {
   resolve({ fields, files });
  });

  bb.on('error', (err) => {
   reject(err);
  });

  // Write the body to busboy
  const body = Buffer.from(event.body, event.isBase64Encoded ? 'base64' : 'utf8');
  bb.write(body);
  bb.end();
 });
}

// Helper function to create folder structure
async function createProjectFolders(drive, projectId, photoType) {
 const projectFolderName = `Project_${projectId}`;
 const photoFolderName = photoType === 'before' ? 'Before_Photos' : 'After_Photos';

 try {
  // Create main ObserverGenerator_Projects folder (or find existing)
  const mainFolderId = await findOrCreateFolder(drive, 'ObserverGenerator_Projects');

  // Create project folder
  const projectFolderId = await findOrCreateFolder(drive, projectFolderName, mainFolderId);
  console.log(`📁 Project folder: ${projectFolderName} (ID: ${projectFolderId})`);

  // Create photo type folder
  const photoFolderId = await findOrCreateFolder(drive, photoFolderName, projectFolderId);
  console.log(`📁 Photo folder: ${photoFolderName} (ID: ${photoFolderId})`);

  return photoFolderId;
 } catch (error) {
  console.error('Error creating folder structure:', error);
  throw error;
 }
}

// Helper function to find or create a folder
async function findOrCreateFolder(drive, name, parentId = null) {
 try {
  console.log(`🔍 Looking for folder: ${name}, Parent ID: ${parentId}`);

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

// Helper function to upload file
async function uploadFile(drive, file, fileName, folderId) {
 const fileMetadata = {
  name: fileName,
  parents: [folderId],
 };

 // Convert buffer to readable stream for Google Drive API
 const { Readable } = await import('stream');
 const bufferStream = new Readable();
 bufferStream.push(file.buffer);
 bufferStream.push(null); // End the stream

 const media = {
  mimeType: file.mimetype,
  body: bufferStream,
 };

 return await drive.files.create({
  resource: fileMetadata,
  media: media,
  fields: 'id',
 });
}

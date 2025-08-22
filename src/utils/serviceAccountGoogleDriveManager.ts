import { googleDriveConfig, isGoogleDriveConfigured } from '@/config/googleDriveConfig';

/**
 * Google Drive Manager - SERVICE ACCOUNT AUTHENTICATION
 * 
 * This manager uses a Google Service Account for automatic uploads to razzinasifshaikh3133@gmail.com
 * WITHOUT requiring users to log in or authenticate.
 * 
 * Key features:
 * - Uses Google Service Account for server-side authentication
 * - Automatic JWT token generation
 * - No user interaction required
 * - All images uploaded directly to the target Google Drive
 * - Works completely in the background
 * 
 * How it works:
 * 1. Uses service account credentials from environment variables
 * 2. Generates JWT tokens for authentication
 * 3. Uploads files directly to Google Drive API
 * 4. No OAuth flow or user prompts required
 */

export interface DriveFileResponse {
  success: boolean;
  fileId?: string;
  viewUrl?: string;
  error?: string;
}

class ServiceAccountGoogleDriveManager {
  private static instance: ServiceAccountGoogleDriveManager;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;
  private isInitialized = false;

  private constructor() {}

  public static getInstance(): ServiceAccountGoogleDriveManager {
    if (!ServiceAccountGoogleDriveManager.instance) {
      ServiceAccountGoogleDriveManager.instance = new ServiceAccountGoogleDriveManager();
    }
    return ServiceAccountGoogleDriveManager.instance;
  }

  // Initialize the service account manager
  public async initialize(): Promise<boolean> {
    try {
      if (this.isInitialized) return true;
      
      console.log('Initializing Google Drive Service Account for automatic uploads...');
      console.log('Target account:', googleDriveConfig.targetAccount);
      
      // Check if we have the required configuration
      if (!isGoogleDriveConfigured()) {
        console.warn('Google Drive Service Account not configured properly');
        return false;
      }

      this.isInitialized = true;
      console.log('✅ Google Drive Service Account initialized successfully');
      return true;
    } catch (error) {
      console.error('Error initializing Google Drive Service Account:', error);
      this.isInitialized = false;
      return false;
    }
  }

  // Generate JWT token for service account authentication
  private async generateJWTToken(): Promise<string | null> {
    try {
      const { serviceAccount } = googleDriveConfig;
      
      // JWT header
      const header = {
        alg: 'RS256',
        typ: 'JWT',
      };

      // JWT payload
      const now = Math.floor(Date.now() / 1000);
      const payload = {
        iss: serviceAccount.clientEmail,
        scope: googleDriveConfig.scopes,
        aud: 'https://oauth2.googleapis.com/token',
        exp: now + 3600, // 1 hour
        iat: now,
      };

      // Create JWT
      const encodedHeader = btoa(JSON.stringify(header)).replace(/[+/]/g, (m) => m === '+' ? '-' : '_');
      const encodedPayload = btoa(JSON.stringify(payload)).replace(/[+/]/g, (m) => m === '+' ? '-' : '_');
      
      // For browser environment, we'll use the private key directly
      // Note: In production, this should be handled server-side for security
      const privateKeyPem = serviceAccount.privateKey.replace(/\\n/g, '\n');
      
      // Create signature (simplified approach for browser)
      const dataToSign = `${encodedHeader}.${encodedPayload}`;
      
      // Import private key
      const privateKeyBuffer = this.pemToArrayBuffer(privateKeyPem);
      const cryptoKey = await window.crypto.subtle.importKey(
        'pkcs8',
        privateKeyBuffer,
        {
          name: 'RSASSA-PKCS1-v1_5',
          hash: 'SHA-256',
        },
        false,
        ['sign']
      );

      // Sign the data
      const signature = await window.crypto.subtle.sign(
        'RSASSA-PKCS1-v1_5',
        cryptoKey,
        new TextEncoder().encode(dataToSign)
      );

      // Base64url encode signature
      const encodedSignature = btoa(String.fromCharCode(...new Uint8Array(signature)))
        .replace(/[+/]/g, (m) => m === '+' ? '-' : '_')
        .replace(/=/g, '');

      return `${dataToSign}.${encodedSignature}`;
    } catch (error) {
      console.error('Error generating JWT token:', error);
      return null;
    }
  }

  // Helper to convert PEM to ArrayBuffer
  private pemToArrayBuffer(pem: string): ArrayBuffer {
    const pemContents = pem
      .replace(/-----BEGIN PRIVATE KEY-----/, '')
      .replace(/-----END PRIVATE KEY-----/, '')
      .replace(/\s/g, '');
    
    const binaryString = atob(pemContents);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }

  // Get access token using service account
  private async getAccessToken(): Promise<string | null> {
    try {
      // Check if current token is still valid
      if (this.accessToken && Date.now() < this.tokenExpiry) {
        return this.accessToken;
      }

      // Generate new JWT token
      const jwtToken = await this.generateJWTToken();
      if (!jwtToken) {
        throw new Error('Failed to generate JWT token');
      }

      // Exchange JWT for access token
      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion: jwtToken,
        }),
      });

      if (!response.ok) {
        throw new Error(`Token exchange failed: ${response.statusText}`);
      }

      const tokenData = await response.json();
      this.accessToken = tokenData.access_token;
      this.tokenExpiry = Date.now() + (tokenData.expires_in * 1000) - 60000; // 1 minute buffer

      console.log('✅ Service account access token obtained');
      return this.accessToken;
    } catch (error) {
      console.error('Error getting access token:', error);
      return null;
    }
  }

  // Create folder structure in Google Drive
  private async createProjectFolders(projectId: string, photoType: 'before' | 'after'): Promise<string | null> {
    try {
      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        throw new Error('No access token available');
      }

      const { folderStructure } = googleDriveConfig;
      
      // 1. Check/Create root folder
      let rootFolderId = await this.findOrCreateFolder(folderStructure.rootFolder, null, accessToken);
      if (!rootFolderId) throw new Error('Failed to create root folder');

      // 2. Check/Create project folder
      const projectFolderName = `Project_${projectId}`;
      let projectFolderId = await this.findOrCreateFolder(projectFolderName, rootFolderId, accessToken);
      if (!projectFolderId) throw new Error('Failed to create project folder');

      // 3. Check/Create photo type folder
      const photoFolderName = photoType === 'before' ? folderStructure.beforePhotosFolder : folderStructure.afterPhotosFolder;
      let photoFolderId = await this.findOrCreateFolder(photoFolderName, projectFolderId, accessToken);
      if (!photoFolderId) throw new Error('Failed to create photo folder');

      return photoFolderId;
    } catch (error) {
      console.error('Error creating project folders:', error);
      return null;
    }
  }

  // Find or create a folder
  private async findOrCreateFolder(folderName: string, parentId: string | null, accessToken: string): Promise<string | null> {
    try {
      // Search for existing folder
      const query = parentId 
        ? `name='${folderName}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder'`
        : `name='${folderName}' and mimeType='application/vnd.google-apps.folder'`;

      const searchResponse = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (searchResponse.ok) {
        const searchResult = await searchResponse.json();
        if (searchResult.files && searchResult.files.length > 0) {
          return searchResult.files[0].id;
        }
      }

      // Create new folder if not found
      const folderMetadata = {
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder',
        parents: parentId ? [parentId] : undefined,
      };

      const createResponse = await fetch(
        'https://www.googleapis.com/drive/v3/files',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(folderMetadata),
        }
      );

      if (createResponse.ok) {
        const result = await createResponse.json();
        console.log(`📁 Created folder: ${folderName}`);
        return result.id;
      }

      throw new Error(`Failed to create folder: ${createResponse.statusText}`);
    } catch (error) {
      console.error(`Error finding/creating folder ${folderName}:`, error);
      return null;
    }
  }

  // Make file publicly viewable
  private async makeFilePublic(fileId: string, accessToken: string): Promise<void> {
    try {
      await fetch(
        `https://www.googleapis.com/drive/v3/files/${fileId}/permissions`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            role: 'reader',
            type: 'anyone',
          }),
        }
      );
    } catch (error) {
      console.warn('Warning: Could not make file public:', error);
    }
  }

  // Upload file to Google Drive
  public async uploadFile(file: File, fileName: string, projectId: string, photoType: 'before' | 'after'): Promise<DriveFileResponse> {
    try {
      if (!this.isInitialized) {
        const initialized = await this.initialize();
        if (!initialized) {
          return { success: false, error: 'Service account not initialized' };
        }
      }

      const accessToken = await this.getAccessToken();
      if (!accessToken) {
        return { success: false, error: 'Failed to obtain access token' };
      }

      // Create folder structure
      const folderId = await this.createProjectFolders(projectId, photoType);
      if (!folderId) {
        return { success: false, error: 'Failed to create project folders' };
      }

      // Upload the file
      const metadata = {
        name: fileName,
        parents: [folderId],
      };

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', file);

      const response = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: form,
        }
      );

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      
      // Make the file publicly viewable
      await this.makeFilePublic(result.id, accessToken);
      
      // Generate view URL
      const viewUrl = `https://drive.google.com/file/d/${result.id}/view`;

      console.log(`✅ File uploaded successfully to Google Drive: ${fileName}`);
      return {
        success: true,
        fileId: result.id,
        viewUrl: viewUrl,
      };
    } catch (error) {
      console.error('Error uploading file to Google Drive:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed',
      };
    }
  }

  // Check if the service account is ready
  public isReady(): boolean {
    return this.isInitialized && isGoogleDriveConfigured();
  }

  // Get status message
  public getStatusMessage(): string {
    if (!isGoogleDriveConfigured()) {
      return 'Service account not configured';
    }
    if (!this.isInitialized) {
      return 'Service account not initialized';
    }
    return 'Service account ready for automatic uploads';
  }
}

export default ServiceAccountGoogleDriveManager;

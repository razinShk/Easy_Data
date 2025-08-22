import { googleDriveConfig, isGoogleDriveConfigured } from '@/config/googleDriveConfig';

/**
 * Token-Based Google Drive Manager - SIMPLIFIED AUTOMATIC UPLOADS
 * 
 * This manager uses a pre-generated long-lived access token for automatic uploads.
 * This is a simplified approach that doesn't require complex server-side authentication.
 * 
 * Key features:
 * - Uses pre-configured access token
 * - No user authentication required
 * - Automatic uploads to razzinasifshaikh3133@gmail.com
 * - Simple setup with environment variables
 * 
 * Setup:
 * 1. Generate a long-lived access token using Google OAuth Playground
 * 2. Add the token to environment variables
 * 3. All uploads happen automatically
 */

export interface DriveFileResponse {
  success: boolean;
  fileId?: string;
  viewUrl?: string;
  error?: string;
}

class TokenBasedGoogleDriveManager {
  private static instance: TokenBasedGoogleDriveManager;
  private accessToken: string;
  private refreshToken: string;
  private tokenExpiry: number | null = null;
  private isInitialized = false;

  private constructor() {
    this.accessToken = import.meta.env.VITE_GOOGLE_ACCESS_TOKEN || '';
    this.refreshToken = import.meta.env.VITE_GOOGLE_REFRESH_TOKEN || '';
    
    // Debug logging
    console.log('🔧 TokenBasedGoogleDriveManager Constructor:');
    console.log('- Access Token:', this.accessToken ? `${this.accessToken.substring(0, 20)}...` : 'NOT SET');
    console.log('- Refresh Token:', this.refreshToken ? `${this.refreshToken.substring(0, 20)}...` : 'NOT SET');
  }

  public static getInstance(): TokenBasedGoogleDriveManager {
    if (!TokenBasedGoogleDriveManager.instance) {
      TokenBasedGoogleDriveManager.instance = new TokenBasedGoogleDriveManager();
    }
    return TokenBasedGoogleDriveManager.instance;
  }

  // Initialize the manager
  public async initialize(): Promise<boolean> {
    try {
      if (this.isInitialized) return true;
      
      console.log('Initializing Token-Based Google Drive Manager...');
      console.log('Target account:', googleDriveConfig.targetAccount);
      
      // Check if we have the access token
      if (!this.accessToken) {
        console.warn('Google Drive access token not configured');
        return false;
      }

      // Test the token by making a simple API call
      const isValid = await this.validateToken();
      if (!isValid) {
        console.warn('Google Drive access token is invalid or expired');
        return false;
      }

      this.isInitialized = true;
      console.log('✅ Token-Based Google Drive Manager initialized successfully');
      return true;
    } catch (error) {
      console.error('Error initializing Token-Based Google Drive Manager:', error);
      this.isInitialized = false;
      return false;
    }
  }

  // Validate the access token and refresh if needed
  private async validateToken(): Promise<boolean> {
    try {
      // Check if token is expired and refresh if needed
      if (this.tokenExpiry && Date.now() >= this.tokenExpiry) {
        console.log('🔄 Access token expired, refreshing...');
        const refreshed = await this.refreshAccessToken();
        if (!refreshed) {
          return false;
        }
      }

      const response = await fetch('https://www.googleapis.com/drive/v3/about?fields=user', {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Access token validated for user:', data.user?.emailAddress);
        return true;
      }

      // If token validation fails, try to refresh
      if (response.status === 401 && this.refreshToken) {
        console.log('🔄 Access token invalid, attempting refresh...');
        const refreshed = await this.refreshAccessToken();
        if (refreshed) {
          // Try validation again with new token
          return await this.validateToken();
        }
      }

      return false;
    } catch (error) {
      console.error('Error validating token:', error);
      return false;
    }
  }

  // Refresh access token using refresh token
  private async refreshAccessToken(): Promise<boolean> {
    try {
      if (!this.refreshToken) {
        console.warn('No refresh token available for automatic token refresh');
        return false;
      }

      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID || 'YOUR_GOOGLE_CLIENT_ID',
          client_secret: import.meta.env.VITE_GOOGLE_CLIENT_SECRET || 'YOUR_GOOGLE_CLIENT_SECRET',
          refresh_token: this.refreshToken,
          grant_type: 'refresh_token',
        }),
      });

      if (response.ok) {
        const data = await response.json();
        this.accessToken = data.access_token;
        this.tokenExpiry = Date.now() + (data.expires_in * 1000) - 60000; // Refresh 1 minute early
        
        console.log('✅ Access token refreshed successfully');
        return true;
      } else {
        const errorData = await response.text();
        console.error('❌ Failed to refresh access token:', response.status, errorData);
        return false;
      }
    } catch (error) {
      console.error('❌ Error refreshing access token:', error);
      return false;
    }
  }

  // Ensure we have a valid access token before making API calls
  private async ensureValidToken(): Promise<boolean> {
    // Check if token is expired or about to expire
    if (this.tokenExpiry && Date.now() >= (this.tokenExpiry - 60000)) {
      console.log('🔄 Token expiring soon, refreshing...');
      return await this.refreshAccessToken();
    }
    return true;
  }

  // Create folder structure in Google Drive
  private async createProjectFolders(projectId: string, photoType: 'before' | 'after'): Promise<string | null> {
    try {
      const { folderStructure } = googleDriveConfig;
      
      // 1. Check/Create root folder
      let rootFolderId = await this.findOrCreateFolder(folderStructure.rootFolder, null);
      if (!rootFolderId) throw new Error('Failed to create root folder');

      // 2. Check/Create project folder
      const projectFolderName = `Project_${projectId}`;
      let projectFolderId = await this.findOrCreateFolder(projectFolderName, rootFolderId);
      if (!projectFolderId) throw new Error('Failed to create project folder');

      // 3. Check/Create photo type folder
      const photoFolderName = photoType === 'before' ? folderStructure.beforePhotosFolder : folderStructure.afterPhotosFolder;
      let photoFolderId = await this.findOrCreateFolder(photoFolderName, projectFolderId);
      if (!photoFolderId) throw new Error('Failed to create photo folder');

      return photoFolderId;
    } catch (error) {
      console.error('Error creating project folders:', error);
      return null;
    }
  }

  // Find or create a folder
  private async findOrCreateFolder(folderName: string, parentId: string | null): Promise<string | null> {
    try {
      // Search for existing folder
      const query = parentId 
        ? `name='${folderName}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`
        : `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;

      const searchResponse = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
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
            Authorization: `Bearer ${this.accessToken}`,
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
  private async makeFilePublic(fileId: string): Promise<void> {
    try {
      await fetch(
        `https://www.googleapis.com/drive/v3/files/${fileId}/permissions`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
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
          return { success: false, error: 'Google Drive manager not initialized' };
        }
      }

      // Ensure we have a valid access token
      const tokenValid = await this.ensureValidToken();
      if (!tokenValid) {
        return { success: false, error: 'Failed to obtain valid access token' };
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
            Authorization: `Bearer ${this.accessToken}`,
          },
          body: form,
        }
      );

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      
      // Make the file publicly viewable
      await this.makeFilePublic(result.id);
      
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

  // Check if the manager is ready
  public isReady(): boolean {
    return this.isInitialized && !!this.accessToken;
  }

  // Get status message
  public getStatusMessage(): string {
    if (!this.accessToken) {
      return 'Access token not configured';
    }
    if (!this.isInitialized) {
      return 'Manager not initialized';
    }
    return 'Ready for automatic uploads';
  }
}

export default TokenBasedGoogleDriveManager;

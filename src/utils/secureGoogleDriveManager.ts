import { googleDriveConfig, isGoogleDriveConfigured } from '@/config/googleDriveConfig';

/**
 * Secure Google Drive Manager - BACKEND SERVICE ACCOUNT
 * 
 * This manager uploads files to Google Drive using a backend service
 * that handles authentication securely server-side.
 * 
 * Key features:
 * - Secure server-side authentication
 * - No private keys exposed to browser
 * - Automatic uploads to razzinasifshaikh3133@gmail.com
 * - No user authentication required
 * 
 * Architecture:
 * 1. Frontend sends file to backend endpoint
 * 2. Backend authenticates with Google using service account
 * 3. Backend uploads file to Google Drive
 * 4. Backend returns file URL to frontend
 */

export interface DriveFileResponse {
  success: boolean;
  fileId?: string;
  viewUrl?: string;
  error?: string;
}

class SecureGoogleDriveManager {
  private static instance: SecureGoogleDriveManager;
  private backendUrl: string;
  private isInitialized = false;

  private constructor() {
    // Use environment variable for backend URL or default to current origin
    this.backendUrl = import.meta.env.VITE_BACKEND_URL || window.location.origin;
  }

  public static getInstance(): SecureGoogleDriveManager {
    if (!SecureGoogleDriveManager.instance) {
      SecureGoogleDriveManager.instance = new SecureGoogleDriveManager();
    }
    return SecureGoogleDriveManager.instance;
  }

  // Initialize the manager
  public async initialize(): Promise<boolean> {
    try {
      if (this.isInitialized) return true;
      
      console.log('Initializing Secure Google Drive Manager...');
      console.log('Backend URL:', this.backendUrl);
      console.log('Target account:', googleDriveConfig.targetAccount);
      
      // Check if backend is available
      const healthCheck = await this.checkBackendHealth();
      if (!healthCheck) {
        console.warn('Backend service not available, falling back to direct upload');
        return false;
      }

      this.isInitialized = true;
      console.log('✅ Secure Google Drive Manager initialized successfully');
      return true;
    } catch (error) {
      console.error('Error initializing Secure Google Drive Manager:', error);
      this.isInitialized = false;
      return false;
    }
  }

  // Check if backend service is healthy
  private async checkBackendHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.backendUrl}/api/drive/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      return response.ok;
    } catch (error) {
      console.warn('Backend health check failed:', error);
      return false;
    }
  }

  // Upload file via backend service
  public async uploadFile(file: File, fileName: string, projectId: string, photoType: 'before' | 'after'): Promise<DriveFileResponse> {
    try {
      if (!this.isInitialized) {
        const initialized = await this.initialize();
        if (!initialized) {
          return { success: false, error: 'Backend service not available' };
        }
      }

      // Prepare form data
      const formData = new FormData();
      formData.append('file', file);
      formData.append('fileName', fileName);
      formData.append('projectId', projectId);
      formData.append('photoType', photoType);

      // Send to backend
      const response = await fetch(`${this.backendUrl}/api/drive/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      
      console.log(`✅ File uploaded successfully via backend: ${fileName}`);
      return {
        success: true,
        fileId: result.fileId,
        viewUrl: result.viewUrl,
      };
    } catch (error) {
      console.error('Error uploading file via backend:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed',
      };
    }
  }

  // Check if the manager is ready
  public isReady(): boolean {
    return this.isInitialized;
  }

  // Get status message
  public getStatusMessage(): string {
    if (!this.isInitialized) {
      return 'Backend service not initialized';
    }
    return 'Backend service ready for automatic uploads';
  }
}

export default SecureGoogleDriveManager;

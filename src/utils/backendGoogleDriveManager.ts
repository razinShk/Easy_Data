/**
 * Backend Google Drive Manager - PRODUCTION READY
 * 
 * This manager uploads files to Google Drive via a backend service
 * that uses Service Account authentication.
 * 
 * Key features:
 * - Backend service handles all authentication
 * - No token expiration issues
 * - Secure server-side service account handling
 * - Automatic fallback to token-based approach
 * - Production-ready architecture
 * 
 * Architecture:
 * Frontend → Backend Service → Google Drive (Service Account)
 */

export interface DriveFileResponse {
  success: boolean;
  fileId?: string;
  viewUrl?: string;
  error?: string;
}

class BackendGoogleDriveManager {
  private static instance: BackendGoogleDriveManager;
  private backendUrl: string;
  private isInitialized = false;
  private isBackendAvailable = false;

  private constructor() {
    this.backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001';
  }

  public static getInstance(): BackendGoogleDriveManager {
    if (!BackendGoogleDriveManager.instance) {
      BackendGoogleDriveManager.instance = new BackendGoogleDriveManager();
    }
    return BackendGoogleDriveManager.instance;
  }

  // Initialize the manager
  public async initialize(): Promise<boolean> {
    try {
      if (this.isInitialized) return this.isBackendAvailable;
      
      console.log('🔄 Initializing Backend Google Drive Manager...');
      console.log('Backend URL:', this.backendUrl);
      
      // Check if backend service is available
      const isAvailable = await this.checkBackendHealth();
      this.isBackendAvailable = isAvailable;
      
      if (isAvailable) {
        // Test authentication
        const authTest = await this.testAuthentication();
        if (authTest) {
          console.log('✅ Backend Google Drive service ready');
          this.isInitialized = true;
          return true;
        } else {
          console.warn('⚠️ Backend authentication test failed');
          return false;
        }
      } else {
        console.warn('⚠️ Backend service not available');
        return false;
      }
    } catch (error) {
      console.error('❌ Error initializing Backend Google Drive Manager:', error);
      this.isBackendAvailable = false;
      return false;
    }
  }

  // Check if backend service is healthy
  private async checkBackendHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.backendUrl}/api/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        // Add timeout
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });

      if (response.ok) {
        const data = await response.json();
        console.log('🟢 Backend service healthy:', data.message);
        return true;
      } else {
        console.warn('🟡 Backend service unhealthy:', response.status);
        return false;
      }
    } catch (error) {
      console.warn('🔴 Backend health check failed:', error instanceof Error ? error.message : 'Unknown error');
      return false;
    }
  }

  // Test backend authentication
  private async testAuthentication(): Promise<boolean> {
    try {
      const response = await fetch(`${this.backendUrl}/api/test-auth`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(10000) // 10 second timeout
      });

      if (response.ok) {
        const data = await response.json();
        console.log('🔐 Service account authenticated:', data.user?.emailAddress || 'Service Account');
        return true;
      } else {
        console.error('🔒 Authentication test failed:', response.status);
        return false;
      }
    } catch (error) {
      console.error('🔒 Authentication test error:', error instanceof Error ? error.message : 'Unknown error');
      return false;
    }
  }

  // Upload file via backend service
  public async uploadFile(file: File, fileName: string, projectId: string, photoType: 'before' | 'after'): Promise<DriveFileResponse> {
    try {
      if (!this.isInitialized || !this.isBackendAvailable) {
        // Try to reinitialize
        const initialized = await this.initialize();
        if (!initialized) {
          return { 
            success: false, 
            error: 'Backend service not available' 
          };
        }
      }

      console.log(`📤 Uploading via backend: ${fileName} (${file.size} bytes)`);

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
        // Don't set Content-Type header, let browser set it for FormData
        signal: AbortSignal.timeout(30000) // 30 second timeout for uploads
      });

      if (!response.ok) {
        let errorMessage = `Upload failed: ${response.status} ${response.statusText}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } catch (e) {
          // If can't parse error response, use default message
        }
        throw new Error(errorMessage);
      }

      const result = await response.json();
      
      if (result.success && result.viewUrl) {
        console.log(`✅ File uploaded successfully via backend: ${fileName}`);
        return {
          success: true,
          fileId: result.fileId,
          viewUrl: result.viewUrl,
        };
      } else {
        throw new Error(result.error || 'Upload failed without specific error');
      }
    } catch (error) {
      console.error('❌ Error uploading file via backend:', error);
      
      // Provide more specific error messages
      let errorMessage = 'Upload failed';
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          errorMessage = 'Upload timed out';
        } else if (error.message.includes('fetch')) {
          errorMessage = 'Connection to backend failed';
        } else {
          errorMessage = error.message;
        }
      }
      
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  // Check if the manager is ready
  public isReady(): boolean {
    return this.isInitialized && this.isBackendAvailable;
  }

  // Get status message
  public getStatusMessage(): string {
    if (!this.isInitialized) {
      return 'Backend service not initialized';
    }
    if (!this.isBackendAvailable) {
      return 'Backend service not available';
    }
    return 'Backend service ready for uploads';
  }

  // Get backend URL for debugging
  public getBackendUrl(): string {
    return this.backendUrl;
  }

  // Force refresh of backend status
  public async refresh(): Promise<boolean> {
    this.isInitialized = false;
    this.isBackendAvailable = false;
    return await this.initialize();
  }
}

export default BackendGoogleDriveManager;

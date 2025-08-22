import { toast } from '@/hooks/use-toast';

export interface DriveUploadResult {
  success: boolean;
  fileId?: string;
  fileName?: string;
  viewUrl?: string;
  driveUrl?: string;
  error?: string;
}

export class NetlifyGoogleDriveManager {
  private currentAccessToken: string | null = null;
  private tokenExpiry: number | null = null;

  constructor() {
    console.log('🔄 Initializing Netlify Google Drive Manager...');
  }

  async initialize(): Promise<boolean> {
    try {
      console.log('🚀 Using Netlify Functions for Google Drive uploads');
      
      // Get a fresh access token
      await this.refreshAccessToken();
      
      if (this.currentAccessToken) {
        console.log('✅ Netlify Google Drive service ready');
        return true;
      } else {
        console.error('❌ Failed to get access token');
        return false;
      }
    } catch (error) {
      console.error('❌ Failed to initialize Netlify Google Drive service:', error);
      toast({
        title: "Google Drive Setup Error",
        description: "Failed to initialize Google Drive service. Please check your configuration.",
        variant: "destructive"
      });
      return false;
    }
  }

  async refreshAccessToken(): Promise<string | null> {
    try {
      console.log('🔄 Refreshing access token via Netlify Function...');
      
      const response = await fetch('/.netlify/functions/refreshToken', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.success && data.access_token) {
        this.currentAccessToken = data.access_token;
        this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000; // Refresh 1 minute early
        console.log('✅ Access token refreshed successfully');
        return data.access_token;
      } else {
        throw new Error(data.error || 'Failed to refresh token');
      }
    } catch (error) {
      console.error('❌ Error refreshing access token:', error);
      toast({
        title: "Token Refresh Failed",
        description: "Failed to refresh Google Drive access token. Please check your Netlify Function configuration.",
        variant: "destructive"
      });
      return null;
    }
  }

  async ensureValidToken(): Promise<string | null> {
    // Check if token exists and is not expired
    if (this.currentAccessToken && this.tokenExpiry && Date.now() < this.tokenExpiry) {
      return this.currentAccessToken;
    }

    // Refresh token if needed
    return await this.refreshAccessToken();
  }

  isReady(): boolean {
    return this.currentAccessToken !== null;
  }

  async uploadFile(file: File, fileName: string, projectId: string, photoType: 'before' | 'after'): Promise<DriveUploadResult> {
    try {
      console.log(`📤 Uploading via Netlify: ${fileName} (${file.size} bytes)`);
      
      // Ensure we have a valid token
      const accessToken = await this.ensureValidToken();
      if (!accessToken) {
        throw new Error('No valid access token available');
      }

      // Create form data
      const formData = new FormData();
      formData.append('file', file);
      formData.append('fileName', fileName);
      formData.append('projectId', projectId);
      formData.append('photoType', photoType);
      formData.append('accessToken', accessToken);

      // Upload via Netlify Function
      const response = await fetch('/.netlify/functions/uploadToDrive', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ File uploaded successfully via Netlify:', result.fileName);
        toast({
          title: "Upload Successful",
          description: `${result.fileName} uploaded to Google Drive`,
        });
        return result;
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error) {
      console.error('❌ Error uploading file via Netlify:', error);
      toast({
        title: "Upload Failed",
        description: `Failed to upload ${fileName}: ${error.message}`,
        variant: "destructive"
      });
      
      return {
        success: false,
        error: error.message,
      };
    }
  }

  getStatus(): string {
    if (this.isReady()) {
      return '✅ Netlify Google Drive service ready';
    } else {
      return '❌ Netlify Google Drive service not ready';
    }
  }

  getConfigurationStatus(): string {
    return 'Using Netlify Functions for secure Google Drive uploads';
  }
}

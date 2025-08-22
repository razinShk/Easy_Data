import { googleDriveConfig, isGoogleDriveConfigured } from '@/config/googleDriveConfig';

/**
 * Google Drive Manager - FORCED CONNECTION TO TARGET ACCOUNT
 * 
 * This manager forces ALL users to connect to: razinasifshaikh@mitacsc.edu.in
 * 
 * Key features:
 * - Uses OAuth login_hint to force target account selection
 * - Validates connected account matches target
 * - Automatically retries if wrong account is connected
 * - All project data is stored in the target account's Drive
 * - Users cannot use their personal Google accounts
 * 
 * How it works:
 * 1. OAuth flow includes login_hint parameter with target email
 * 2. Forces account selection prompt to show target account
 * 3. Validates connected account after authentication
 * 4. Auto-reconnects if wrong account is detected
 */

export interface GoogleDriveConfig {
  clientId: string;
  apiKey: string;
  discoveryDoc: string;
  scopes: string;
}

export interface DriveFileResponse {
  success: boolean;
  fileId?: string;
  viewUrl?: string;
  error?: string;
}

// Modern Google Identity Services types
interface GoogleAuth {
  accounts: {
    oauth2: {
      initTokenClient: (config: any) => any;
    }
  }
}

declare global {
  interface Window {
    gapi: any;
    google: GoogleAuth;
  }
}

class GoogleDriveManager {
  private static instance: GoogleDriveManager;
  private gapi: any = null;
  private tokenClient: any = null;
  private accessToken: string | null = null;
  private isInitialized = false;
  private isSignedIn = false;
  private autoConnectAttempted = false;

  private config: GoogleDriveConfig = {
    clientId: googleDriveConfig.clientId,
    apiKey: googleDriveConfig.apiKey,
    discoveryDoc: googleDriveConfig.discoveryDoc,
    scopes: googleDriveConfig.scopes
  };

  private constructor() {}

  public static getInstance(): GoogleDriveManager {
    if (!GoogleDriveManager.instance) {
      GoogleDriveManager.instance = new GoogleDriveManager();
    }
    return GoogleDriveManager.instance;
  }

  // Initialize Google Drive API with automatic connection
  public async initialize(): Promise<boolean> {
    try {
      if (this.isInitialized) return true;
      
      console.log(`Initializing Google Drive API for automatic connection to ${googleDriveConfig.targetAccount}...`);
      console.log('Current domain:', window.location.origin);
      console.log('Client ID configured:', !!this.config.clientId);
      console.log('API Key configured:', !!this.config.apiKey);
      
      // Check if we have the required configuration
      if (!isGoogleDriveConfigured()) {
        console.warn('Google Drive not configured properly');
        console.warn('Missing configuration:', {
          clientId: !this.config.clientId,
          apiKey: !this.config.apiKey
        });
        return false;
      }

      // Load Google APIs
      await this.loadGapi();
      await this.loadGoogleIdentityServices();

      this.gapi = window.gapi;

      // Initialize GAPI client
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Google API initialization timeout'));
        }, 30000);

        this.gapi.load('client', async () => {
          try {
            await this.gapi.client.init({
              apiKey: this.config.apiKey,
              discoveryDocs: [this.config.discoveryDoc]
            });

            // Initialize the modern token client for automatic connection to specific account
            if (!window.google?.accounts?.oauth2) {
              throw new Error('Google Identity Services not loaded. Check if domain is authorized.');
            }
            
            this.tokenClient = window.google.accounts.oauth2.initTokenClient({
              client_id: this.config.clientId,
              scope: this.config.scopes,
              login_hint: googleDriveConfig.targetAccount, // Force target account
              callback: '', // Will be set dynamically
            });
            
            console.log('✅ Google OAuth token client initialized successfully');

            clearTimeout(timeout);
            resolve();
          } catch (error) {
            clearTimeout(timeout);
            reject(error);
          }
        });
      });

      this.isInitialized = true;
      
      // Immediately attempt automatic connection
      const connected = await this.attemptAutoConnection();
      
      if (connected) {
        console.log('✅ Google Drive API initialized and auto-connected successfully');
      } else {
        console.log('✅ Google Drive API initialized (connection will be attempted on first use)');
      }
      
      return true;
    } catch (error) {
      console.error('Error initializing Google Drive API:', error);
      this.isInitialized = false;
      return false;
    }
  }

  // Attempt automatic connection to target account
  private async attemptAutoConnection(): Promise<boolean> {
    if (this.autoConnectAttempted) return this.isSignedIn;
    this.autoConnectAttempted = true;

    try {
      console.log(`Attempting automatic connection to ${googleDriveConfig.targetAccount}...`);
      
      // First, try to restore from saved state
      if (this.restoreAuthState()) {
        console.log('Restored authentication from saved state');
        return true;
      }

      // If no saved state, attempt silent sign-in
      return await this.performSilentSignIn();
      
    } catch (error) {
      console.error('Auto-connection failed:', error);
      return false;
    }
  }

  // Perform silent sign-in without user interaction
  private async performSilentSignIn(): Promise<boolean> {
    try {
      console.log(`Performing silent sign-in for ${googleDriveConfig.targetAccount}...`);
      
      return new Promise((resolve) => {
        this.tokenClient.callback = (response: any) => {
          if (response.error) {
            console.log(`Silent sign-in failed for ${googleDriveConfig.targetAccount}, will attempt with prompt`);
            console.error('Silent sign-in error details:', response.error);
            console.error('Error type:', response.error_description || 'No description');
            this.performSignInWithPrompt().then(resolve);
            return;
          }
          
          this.accessToken = response.access_token;
          this.isSignedIn = true;
          this.saveAuthState();
          
          console.log(`Successfully connected to Google Drive as ${googleDriveConfig.targetAccount} (silent)`);
          resolve(true);
        };
        
        // Try silent sign-in with specific account hint
        this.tokenClient.requestAccessToken({ 
          prompt: '',
          login_hint: googleDriveConfig.targetAccount
        });
      });
      
    } catch (error) {
      console.error('Silent sign-in error:', error);
      return false;
    }
  }

  // Perform sign-in with user prompt (fallback)
  private async performSignInWithPrompt(): Promise<boolean> {
    try {
      console.log(`Performing sign-in with user prompt for ${googleDriveConfig.targetAccount}...`);
      
      return new Promise((resolve) => {
        this.tokenClient.callback = (response: any) => {
          if (response.error) {
            console.error(`Sign-in with prompt failed for ${googleDriveConfig.targetAccount}:`, response.error);
            console.error('Manual sign-in error type:', response.error_description || 'No description');
            console.error('Current domain during sign-in:', window.location.origin);
            resolve(false);
            return;
          }
          
          this.accessToken = response.access_token;
          this.isSignedIn = true;
          this.saveAuthState();
          
          console.log(`Successfully connected to Google Drive as ${googleDriveConfig.targetAccount}`);
          resolve(true);
        };
        
        // Request with account selection and target account hint
        try {
          console.log('🔄 Requesting access token with account selection...');
          console.log('Domain:', window.location.origin);
          console.log('Target account:', googleDriveConfig.targetAccount);
          
          this.tokenClient.requestAccessToken({ 
            prompt: 'select_account consent',
            login_hint: googleDriveConfig.targetAccount
          });
        } catch (error) {
          console.error('❌ Error requesting access token:', error);
          console.error('This usually means the domain is not authorized in Google Cloud Console');
          resolve(false);
        }
      });
      
    } catch (error) {
      console.error('Sign-in with prompt error:', error);
      return false;
    }
  }

  // Auto-connect method (main entry point for automatic connection)
  public async autoConnect(): Promise<boolean> {
    try {
      if (!this.isInitialized) {
        const initialized = await this.initialize();
        if (!initialized) return false;
      }

      if (this.isSignedIn) {
        // Verify the token is still valid
        return await this.ensureValidToken();
      }

      // If not signed in, attempt auto-connection
      return await this.attemptAutoConnection();
      
    } catch (error) {
      console.error('Auto-connect error:', error);
      return false;
    }
  }

  // Ensure token is still valid
  private async ensureValidToken(): Promise<boolean> {
    if (!this.isSignedIn || !this.accessToken) return false;
    
    try {
      // Test the token by making a simple API call
      const response = await fetch('https://www.googleapis.com/drive/v3/about?fields=user', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });
      
      if (response.ok) {
        return true;
      } else {
        // Token is invalid, clear it and try to reconnect
        console.log('Token expired, attempting reconnection...');
        this.accessToken = null;
        this.isSignedIn = false;
        localStorage.removeItem('googleDriveAuth');
        return await this.attemptAutoConnection();
      }
    } catch (error) {
      console.error('Token validation error:', error);
      return false;
    }
  }

  // Check if user is signed in
  public async isUserSignedIn(): Promise<boolean> {
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    return await this.ensureValidToken();
  }

  // Get user info and validate target account
  public async getUserInfo(): Promise<{name: string, email: string} | null> {
    try {
      if (!this.isSignedIn || !this.accessToken) {
        // Try auto-connecting first
        const connected = await this.autoConnect();
        if (!connected) return null;
      }
      
      const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (response.ok) {
        const userData = await response.json();
        const userEmail = userData.email;
        
        // Validate that we're connected to the target account
        if (userEmail && userEmail !== googleDriveConfig.targetAccount) {
          console.warn(`⚠️  Connected to wrong account: ${userEmail}. Expected: ${googleDriveConfig.targetAccount}`);
          console.warn('Attempting to reconnect to target account...');
          
          // Force reconnection to target account
          await this.signOut();
          const reconnected = await this.autoConnect();
          if (!reconnected) {
            throw new Error(`Failed to connect to target account: ${googleDriveConfig.targetAccount}`);
          }
          
          // Retry getting user info after reconnection
          return await this.getUserInfo();
        }
        
        console.log(`✅ Verified connection to target account: ${userEmail}`);
        return {
          name: userData.name || 'Connected User',
          email: userEmail || googleDriveConfig.targetAccount
        };
      }
    } catch (error) {
      console.error('Error getting user info:', error);
    }
    
    // Return target account info as fallback
    return {
      name: `Target Account: ${googleDriveConfig.targetAccount}`,
      email: googleDriveConfig.targetAccount
    };
  }

  // Validate that we're connected to the correct target account
  public async validateTargetAccount(): Promise<boolean> {
    try {
      const userInfo = await this.getUserInfo();
      if (!userInfo) return false;
      
      const isCorrectAccount = userInfo.email === googleDriveConfig.targetAccount;
      
      if (isCorrectAccount) {
        console.log(`✅ Account validation successful: ${userInfo.email}`);
      } else {
        console.error(`❌ Account validation failed. Connected: ${userInfo.email}, Expected: ${googleDriveConfig.targetAccount}`);
      }
      
      return isCorrectAccount;
    } catch (error) {
      console.error('Error validating target account:', error);
      return false;
    }
  }

  // Save authentication state to localStorage
  private saveAuthState(): void {
    try {
      if (this.accessToken) {
        const authState = {
          accessToken: this.accessToken,
          timestamp: Date.now(),
          expiresIn: 3600000, // 1 hour in milliseconds
          targetAccount: googleDriveConfig.targetAccount
        };
        localStorage.setItem('googleDriveAuth', JSON.stringify(authState));
      }
    } catch (error) {
      console.error('Error saving auth state:', error);
    }
  }

  // Restore authentication state from localStorage
  private restoreAuthState(): boolean {
    try {
      const authStateStr = localStorage.getItem('googleDriveAuth');
      if (!authStateStr) return false;

      const authState = JSON.parse(authStateStr);
      const now = Date.now();
      
      // Check if token is still valid (within 1 hour)
      if (authState.timestamp && (now - authState.timestamp) < authState.expiresIn) {
        this.accessToken = authState.accessToken;
        this.isSignedIn = true;
        console.log(`Google Drive authentication restored for ${authState.targetAccount}`);
        return true;
      } else {
        // Token expired, remove it
        localStorage.removeItem('googleDriveAuth');
        return false;
      }
    } catch (error) {
      console.error('Error restoring auth state:', error);
      localStorage.removeItem('googleDriveAuth');
      return false;
    }
  }

  // Manual sign-in (fallback method)
  public async signIn(): Promise<boolean> {
    try {
      if (!this.isInitialized) {
        const initialized = await this.initialize();
        if (!initialized) return false;
      }

      if (this.isSignedIn) return true;

      return await this.performSignInWithPrompt();
    } catch (error) {
      console.error('Error signing in to Google Drive:', error);
      return false;
    }
  }

  // Sign out
  public async signOut(): Promise<void> {
    try {
      if (this.accessToken && window.google?.accounts?.oauth2) {
        window.google.accounts.oauth2.revoke(this.accessToken, () => {
          console.log('Access token revoked');
        });
      }
      
      this.accessToken = null;
      this.isSignedIn = false;
      this.autoConnectAttempted = false;
      
      // Clear saved authentication state
      localStorage.removeItem('googleDriveAuth');
      
      console.log('Signed out from Google Drive');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  }

  // Load Google API script
  private loadGapi(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.gapi) {
        resolve();
        return;
      }
      
      const script = document.createElement('script');
      script.src = 'https://apis.google.com/js/api.js';
      script.onload = () => resolve();
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  // Load Google Identity Services
  private loadGoogleIdentityServices(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.google?.accounts) {
        resolve();
        return;
      }
      
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.onload = () => resolve();
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  // Upload file to Google Drive
  public async uploadFile(file: File, fileName: string, projectId: string, photoType: 'before' | 'after'): Promise<DriveFileResponse> {
    try {
      if (!this.isSignedIn) {
        const connected = await this.autoConnect();
        if (!connected) {
          return { success: false, error: 'Not authenticated to Google Drive' };
        }
      }

      // Ensure we have a valid token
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

  // Create project folder structure
  private async createProjectFolders(projectId: string, photoType: 'before' | 'after'): Promise<string | null> {
    try {
      // Create root folder for all projects
      const rootFolderId = await this.createFolder(
        googleDriveConfig.folderStructure.rootFolder, 
        'root'
      );
      
      if (!rootFolderId) return null;

      // Create project-specific folder
      const projectFolderName = `Project_${projectId}`;
      const projectFolderId = await this.createFolder(projectFolderName, rootFolderId);
      
      if (!projectFolderId) return null;

      // Create photo type folder (Before_Photos or After_Photos)
      const photoFolderName = photoType === 'before' 
        ? googleDriveConfig.folderStructure.beforePhotosFolder
        : googleDriveConfig.folderStructure.afterPhotosFolder;
        
      const photoFolderId = await this.createFolder(photoFolderName, projectFolderId);
      
      return photoFolderId;
    } catch (error) {
      console.error('Error creating project folders:', error);
      return null;
    }
  }

  // Create a folder in Google Drive
  private async createFolder(name: string, parentId: string): Promise<string | null> {
    try {
      // First, check if folder already exists
      const existingFolder = await this.findFolder(name, parentId);
      if (existingFolder) {
        return existingFolder;
      }

      // Create new folder
      const metadata = {
        name: name,
        mimeType: 'application/vnd.google-apps.folder',
        parents: parentId === 'root' ? ['root'] : [parentId],
      };

      const response = await fetch('https://www.googleapis.com/drive/v3/files', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(metadata),
      });

      if (!response.ok) {
        throw new Error(`Failed to create folder: ${response.statusText}`);
      }

      const result = await response.json();
      console.log(`📁 Created folder: ${name}`);
      return result.id;
    } catch (error) {
      console.error(`Error creating folder ${name}:`, error);
      return null;
    }
  }

  // Find existing folder
  private async findFolder(name: string, parentId: string): Promise<string | null> {
    try {
      const query = `name='${name}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
      
      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to search folders: ${response.statusText}`);
      }

      const result = await response.json();
      return result.files && result.files.length > 0 ? result.files[0].id : null;
    } catch (error) {
      console.error(`Error finding folder ${name}:`, error);
      return null;
    }
  }

  // Make file publicly viewable
  private async makeFilePublic(fileId: string): Promise<void> {
    try {
      const permission = {
        role: 'reader',
        type: 'anyone',
      };

      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files/${fileId}/permissions`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(permission),
        }
      );

      if (!response.ok) {
        console.warn('Failed to make file public, but upload succeeded');
      }
    } catch (error) {
      console.warn('Error making file public:', error);
    }
  }
}

export default GoogleDriveManager; 
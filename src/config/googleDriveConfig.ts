// Google Drive Service Account Configuration
// 
// This system uses a Google Service Account for automatic uploads to razzinasifshaikh3133@gmail.com
// WITHOUT requiring users to log in or authenticate.
// 
// Setup Instructions:
// 1. Go to Google Cloud Console (https://console.cloud.google.com/)
// 2. Create a new project or select existing project
// 3. Enable Google Drive API:
//    - Go to "APIs & Services" > "Library"
//    - Search for "Google Drive API" and enable it
// 4. Create a Service Account:
//    - Go to "APIs & Services" > "Credentials"
//    - Click "Create Credentials" > "Service Account"
//    - Enter service account details
//    - Download the JSON key file
// 5. Share the target Google Drive folder with the service account email
// 6. Add the service account credentials to environment variables
// 7. All image uploads will happen automatically without user login

export const googleDriveConfig = {
  // Netlify Functions Configuration (Production)
  netlify: {
    enabled: import.meta.env.VITE_USE_NETLIFY_FUNCTIONS === 'true',
  },

  // Backend Service Configuration (Alternative)
  backend: {
    url: import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001',
    enabled: import.meta.env.VITE_USE_BACKEND === 'true',
  },

  // Token Configuration (Development/Fallback)
  accessToken: import.meta.env.VITE_GOOGLE_ACCESS_TOKEN || '',
  
  // Target account where files will be stored
  targetAccount: 'razinasifshaikh@mitacsc.edu.in',
  
  // Automatic upload settings
  autoUpload: {
    enabled: true,
    targetEmail: 'razinasifshaikh@mitacsc.edu.in',
    useNetlify: import.meta.env.VITE_USE_NETLIFY_FUNCTIONS === 'true',
    useBackend: import.meta.env.VITE_USE_BACKEND === 'true',
    skipUserAuth: true,
  },
  
  discoveryDoc: 'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest',
  scopes: 'https://www.googleapis.com/auth/drive.file',
  
  // Drive folder structure
  folderStructure: {
    rootFolder: 'ObserverGenerator_Projects',
    beforePhotosFolder: 'Before_Photos',
    afterPhotosFolder: 'After_Photos'
  },
  
  // File settings
  fileSettings: {
    maxFileSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'],
    compressionQuality: 0.8
  }
};

// Helper to check if Google Drive is properly configured
export const isGoogleDriveConfigured = (): boolean => {
  if (googleDriveConfig.netlify.enabled) {
    return true; // Netlify Functions handle their own config
  }
  if (googleDriveConfig.backend.enabled) {
    return !!googleDriveConfig.backend.url;
  }
  return !!googleDriveConfig.accessToken;
};

// Helper to check if we should use Netlify Functions
export const shouldUseNetlify = (): boolean => {
  return googleDriveConfig.netlify.enabled;
};

// Helper to check if we should use backend service
export const shouldUseBackend = (): boolean => {
  return !shouldUseNetlify() && googleDriveConfig.backend.enabled && !!googleDriveConfig.backend.url;
};

// Helper to check if token-based auth is configured
export const isTokenConfigured = (): boolean => {
  return !!googleDriveConfig.accessToken;
};

// Get configuration status message
export const getConfigurationStatus = (): string => {
  if (shouldUseNetlify()) {
    return 'Google Drive configured via Netlify Functions (Production Mode)';
  }
  
  if (shouldUseBackend()) {
    if (!googleDriveConfig.backend.url) {
      return 'Backend URL is missing. Please add VITE_BACKEND_URL to your environment variables.';
    }
    return `Google Drive configured via backend service: ${googleDriveConfig.backend.url}`;
  }
  
  if (!googleDriveConfig.accessToken) {
    return 'Google Access Token is missing. Please add VITE_GOOGLE_ACCESS_TOKEN to your environment variables or enable Netlify Functions.';
  }
  
  return `Google Drive configured with access token for uploads to ${googleDriveConfig.targetAccount}`;
}; 
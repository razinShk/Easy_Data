// Google API Type Definitions for TypeScript

declare global {
  interface Window {
    gapi: {
      load: (api: string, options: { callback: () => void; onerror: (error: any) => void }) => void;
      client: {
        init: (config: {
          apiKey: string;
          clientId: string;
          discoveryDocs: string[];
          scope: string;
        }) => Promise<void>;
        drive: {
          files: {
            create: (params: {
              resource: {
                name: string;
                mimeType?: string;
                parents?: string[];
                description?: string;
              };
              fields?: string;
            }) => Promise<{ result: { id: string } }>;
            list: (params: {
              q: string;
              fields: string;
            }) => Promise<{ result: { files: Array<{ id: string; name: string }> } }>;
            delete: (params: { fileId: string }) => Promise<void>;
          };
          permissions: {
            create: (params: {
              fileId: string;
              resource: {
                role: string;
                type: string;
              };
            }) => Promise<void>;
          };
        };
      };
      auth2: {
        getAuthInstance: () => {
          isSignedIn: {
            get: () => boolean;
          };
          signIn: () => Promise<void>;
          signOut: () => Promise<void>;
          currentUser: {
            get: () => {
              getAuthResponse: () => {
                access_token: string;
              };
              getBasicProfile: () => {
                getName: () => string;
                getEmail: () => string;
              };
            };
          };
        };
      };
    };
  }
}

// Google Drive API specific types
export interface GoogleDriveFile {
  id: string;
  name: string;
  mimeType: string;
  parents?: string[];
  webViewLink?: string;
  webContentLink?: string;
  description?: string;
  createdTime?: string;
  modifiedTime?: string;
  size?: string;
}

export interface GoogleDriveFolder {
  id: string;
  name: string;
  parents?: string[];
}

export interface GoogleAuthUser {
  name: string;
  email: string;
  imageUrl?: string;
}

export interface GoogleApiError {
  error: {
    code: number;
    message: string;
    status: string;
  };
}

export interface DriveUploadResponse {
  id: string;
  name: string;
  mimeType: string;
  parents: string[];
  webViewLink: string;
}

export {}; 
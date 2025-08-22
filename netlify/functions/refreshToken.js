import { GoogleAuth } from 'googleapis';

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

 try {
  // Check for Service Account credentials first (preferred)
  const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
  const projectId = process.env.GOOGLE_PROJECT_ID;

  if (serviceAccountEmail && privateKey && projectId) {
   console.log('🔄 Getting access token via Service Account...');
   return await getServiceAccountToken(serviceAccountEmail, privateKey, projectId, headers);
  }

  // Fallback to OAuth refresh token method
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!refreshToken || !clientId || !clientSecret) {
   throw new Error('Missing required environment variables. Need either Service Account credentials or OAuth refresh token.');
  }

  console.log('🔄 Refreshing Google access token...');

  // Request new access token from Google
  const response = await fetch('https://oauth2.googleapis.com/token', {
   method: 'POST',
   headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
   body: new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
   }),
  });

  if (!response.ok) {
   const errorData = await response.text();
   console.error('❌ Token refresh failed:', errorData);
   throw new Error(`Token refresh failed: ${response.status}`);
  }

  const data = await response.json();

  console.log('✅ Token refreshed successfully');

  return {
   statusCode: 200,
   headers,
   body: JSON.stringify({
    success: true,
    access_token: data.access_token,
    expires_in: data.expires_in,
    token_type: data.token_type,
   }),
  };

 } catch (error) {
  console.error('❌ Error refreshing token:', error);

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

// Service Account token generation function using googleapis
async function getServiceAccountToken(serviceAccountEmail, privateKey, projectId, headers) {
 try {
  console.log('🔄 Creating Service Account auth...');

  // Create Google Auth instance with Service Account
  const auth = new GoogleAuth({
   credentials: {
    client_email: serviceAccountEmail,
    private_key: privateKey,
    project_id: projectId,
   },
   scopes: ['https://www.googleapis.com/auth/drive'],
   subject: 'razinasifshaikh@mitacsc.edu.in', // Impersonate this user
  });

  // Get access token
  const authClient = await auth.getClient();
  const accessTokenResponse = await authClient.getAccessToken();

  if (accessTokenResponse.token) {
   console.log('✅ Service Account token generated successfully');

   return {
    statusCode: 200,
    headers: {
     ...headers,
     'Content-Type': 'application/json',
    },
    body: JSON.stringify({
     success: true,
     access_token: accessTokenResponse.token,
     expires_in: 3600, // Service account tokens typically last 1 hour
     token_type: 'Bearer',
    }),
   };
  } else {
   throw new Error('Failed to get access token from service account');
  }
 } catch (error) {
  console.error('❌ Service Account error:', error);
  throw error;
 }
}

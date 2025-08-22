# Google Drive Integration Troubleshooting Guide

## Overview
This application integrates with Google Drive to store before/after photos. This guide helps resolve common setup and authentication issues.

## Common Issues and Solutions

### 1. Google Drive Authentication Errors

#### `idpiframe_initialization_failed` Error
**Problem**: This error indicates the application needs to use Google Identity Services (GIS) instead of the older GAPI authentication.

**Solution**: 
- The application has been updated to use modern Google Identity Services
- Ensure your Google Cloud Console project is configured with the latest OAuth 2.0 settings
- **No action needed from users** - the code automatically handles this

#### Content Security Policy (CSP) Errors
**Problem**: Browser blocks Google API scripts due to security policies.

**Error Examples**:
```
Refused to load the script 'https://www.gstatic.com/_/mss/boq-identity/_/js/...' because it violates CSP directive
```

**Solution**:
- **Development**: CSP is automatically disabled in development mode
- **Production**: CSP headers include all necessary Google domains
- **Manual Override**: If needed, see `CSP_ALTERNATIVE.md` for additional solutions

### 2. Configuration Issues

#### Missing Environment Variables
**Problem**: Google Drive integration fails to initialize.

**Error**: `Google Drive not configured: Missing client ID or API key`

**Solution**: Add these to your `.env` file:
```env
VITE_GOOGLE_CLIENT_ID=your_client_id_here
VITE_GOOGLE_API_KEY=your_api_key_here
```

#### Invalid Client ID or API Key
**Problem**: Authentication fails with permission errors.

**Solution**: 
1. Verify credentials in Google Cloud Console
2. Ensure OAuth 2.0 Client ID is for "Web application" type
3. Check API key has Google Drive API enabled
4. Verify authorized JavaScript origins include your domain

### 3. Google Cloud Console Setup

#### Required APIs
Enable these APIs in Google Cloud Console:
- Google Drive API
- Google+ API (for user info)

#### OAuth 2.0 Configuration
**Authorized JavaScript origins**:
- `http://localhost:8080` (development)
- `http://localhost:8081` (development)
- `http://localhost:8082` (development)
- Your production domain

**Authorized redirect URIs**: Not required for this implementation

### 4. Network and Firewall Issues

#### Corporate Firewall Blocking
**Problem**: Google APIs are blocked by corporate firewalls.

**Solution**:
- Contact IT to whitelist Google API domains
- Use Supabase storage as fallback (automatic in the app)

#### Slow Network Connection
**Problem**: Initialization timeout errors.

**Solution**: The timeout is set to 15 seconds. On slow connections:
- Refresh the page to retry
- Check network stability
- Use Supabase storage if persistent issues

### 5. Modern Browser Compatibility

#### Supported Browsers
- Chrome 80+
- Firefox 75+
- Safari 14+
- Edge 80+

#### Browser Security Features
**Third-party cookie blocking**: May affect authentication
**Solution**: Allow cookies for Google domains or use incognito mode for testing

### 6. Development Environment Issues

#### Local HTTPS Requirement
**Problem**: Some Google API features require HTTPS.

**Current Status**: The application works with HTTP in development
**Production**: Ensure HTTPS is enabled

#### Port Conflicts
**Problem**: Development server starts on different ports.

**Solution**: The application automatically handles ports 8080, 8081, 8082
- Update Google Cloud Console authorized origins if using different ports

### 7. User Experience Issues

#### Sign-in Popup Blocked
**Problem**: Browser blocks Google sign-in popup.

**Solution**:
- Allow popups for your domain
- User will see popup blocker notification
- Click "Connect Drive" again after allowing popups

#### Authentication Token Expiration
**Problem**: User gets signed out unexpectedly.

**Solution**: 
- Automatic re-authentication when needed
- User can manually sign in again
- Photos automatically upload to Supabase as fallback

### 8. Fallback to Supabase

The application includes automatic fallback to Supabase storage:
- **When**: Google Drive is unavailable or authentication fails
- **Automatic**: No user action required
- **Manual**: Use the storage provider toggle in the interface

### 9. Debugging Steps

#### Enable Debug Logging
1. Open browser Developer Tools (F12)
2. Go to Console tab
3. Look for Google Drive related messages

#### Common Debug Messages
- `"Google Drive API initialized successfully with GIS"` ✅ Good
- `"Google Drive not configured"` ⚠️ Missing credentials
- `"Sign-in error"` ❌ Authentication failed
- `"Falling back to Supabase"` ℹ️ Using fallback storage

#### Testing Authentication
1. Click "Connect Drive" button
2. Watch console for error messages
3. Check Network tab for failed requests
4. Verify popup appears and completes sign-in

### 10. Advanced Troubleshooting

#### Clear Browser Cache
Sometimes cached scripts cause issues:
1. Hard refresh (Ctrl+Shift+R)
2. Clear site data in developer tools
3. Try incognito/private browsing mode

#### Test Different Environment
- Try on different device/network
- Test in different browser
- Compare development vs production behavior

## Getting Help

If issues persist:
1. Check browser console for specific error messages
2. Verify Google Cloud Console configuration
3. Test with Supabase storage only (disable Google Drive)
4. Contact support with console error logs

## Migration Notes

### From Legacy GAPI to Google Identity Services
**Completed**: The application now uses modern Google Identity Services
**Benefits**: 
- Better security and performance
- Resolves CSP compatibility issues
- Future-proof authentication
- Improved user experience

**No Action Required**: Migration is automatic

## Recent Updates

### v2.0 - Modern Authentication
- ✅ Migrated to Google Identity Services (GIS)
- ✅ Resolved `idpiframe_initialization_failed` errors
- ✅ Improved CSP compatibility
- ✅ Enhanced error handling and fallback
- ✅ Better development experience

### v1.1 - CSP Improvements  
- ✅ CSP disabled in development mode
- ✅ Production CSP includes all required domains
- ✅ Supabase domains added to CSP whitelist
- ✅ Alternative CSP solutions documented 
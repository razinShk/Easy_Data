# CSP Alternative Solution - Development Mode

## If You Continue Having CSP Issues

If the Google Drive integration still shows CSP errors after trying the main solution, here's an alternative approach for **development only**.

### 🚨 **Quick Fix for Development Only**

This approach temporarily disables CSP restrictions for local development while keeping them enabled for production.

#### Option 1: Comment Out CSP Meta Tag (Simplest)

1. **Open `index.html`**
2. **Comment out the CSP meta tag**:

```html
<!-- Temporarily disabled for development -->
<!-- 
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: data: https://apis.google.com https://www.gstatic.com https://accounts.google.com https://content.googleapis.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://apis.google.com https://www.googleapis.com https://accounts.google.com https://drive.google.com https://www.gstatic.com https://www.google.com https://content.googleapis.com https://*.supabase.co https://*.supabase.com wss://*.supabase.co wss://*.supabase.com; frame-src 'self' https://accounts.google.com https://drive.google.com https://content.googleapis.com https://www.google.com; img-src 'self' data: blob: https: http:; media-src 'self' blob: data:; object-src 'none'; base-uri 'self'">
-->
```

3. **Save and refresh browser**

#### Option 2: Environment-Based CSP (Advanced)

Create a conditional CSP that only applies in production:

1. **Update `vite.config.ts`**:

```typescript
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    // Only apply CSP in production builds
    ...(mode === 'production' && {
      headers: {
        'Content-Security-Policy': [
          "default-src 'self'",
          "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: data: https://apis.google.com https://www.gstatic.com https://accounts.google.com https://content.googleapis.com",
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com", 
          "connect-src 'self' https://apis.google.com https://www.googleapis.com https://accounts.google.com https://drive.google.com https://www.gstatic.com https://www.google.com https://content.googleapis.com https://*.supabase.co https://*.supabase.com wss://*.supabase.co wss://*.supabase.com",
          "frame-src 'self' https://accounts.google.com https://drive.google.com https://content.googleapis.com https://www.google.com",
          "img-src 'self' data: blob: https: http:",
          "media-src 'self' blob: data:",
          "object-src 'none'",
          "base-uri 'self'"
        ].join('; ')
      }
    })
  },
  // ... rest of config
}));
```

#### Option 3: Browser Flag Override

For Chrome/Edge development:
1. **Close all browser windows**
2. **Start browser with CSP disabled**:
   ```bash
   # Windows
   chrome.exe --disable-web-security --disable-features=VizDisplayCompositor
   
   # Mac
   open -a "Google Chrome" --args --disable-web-security --disable-features=VizDisplayCompositor
   ```
3. **Navigate to your app**

### ⚠️ **Important Notes**

1. **Development Only**: These solutions are only for local development
2. **Re-enable for Production**: Always re-enable CSP for production deployments
3. **Security Warning**: Never deploy to production without proper CSP
4. **Browser Cache**: Clear cache after making CSP changes

### 🎯 **When to Use This**

Use this alternative approach if:
- ❌ Main CSP solution still shows errors
- ❌ Google Drive API won't initialize
- ❌ You need to work quickly without CSP debugging
- ✅ You're only working in development mode

### 🔄 **Reverting Back**

To re-enable CSP later:
1. **Uncomment the CSP meta tag** in `index.html`
2. **Restore original `vite.config.ts`**
3. **Restart development server**
4. **Clear browser cache**

### 🎉 **Expected Results**

After applying the alternative solution:
- ✅ No CSP errors in console
- ✅ Google Drive API initializes successfully
- ✅ Supabase connections work normally
- ✅ All app functionality works
- ⚠️ Less security (development only)

### 📝 **Production Considerations**

When deploying to production:
- ✅ Re-enable CSP with proper domains
- ✅ Test in production environment
- ✅ Use environment variables for CSP configuration
- ✅ Consider using CSP reporting for monitoring

This alternative approach ensures you can continue development while CSP configuration is refined for production use.

---

**Remember**: This is a temporary development solution. For production, always use proper CSP configuration! 
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    // Only apply CSP headers in production mode to avoid development issues
    ...(mode === 'production' && {
      headers: {
        // Allow Google API scripts and domains for Google Drive integration + Supabase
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
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));

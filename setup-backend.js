#!/usr/bin/env node

/**
 * Backend Setup Script
 * Helps set up the backend service for Google Drive uploads
 */

import { execSync } from 'child_process';
import { existsSync, writeFileSync, readFileSync } from 'fs';
import { join } from 'path';

console.log('🚀 Setting up Google Drive Backend Service...\n');

// Check if we're in the right directory
if (!existsSync('package.json')) {
 console.error('❌ Please run this script from the project root directory');
 process.exit(1);
}

// Create backend directory if it doesn't exist
if (!existsSync('backend')) {
 console.log('📁 Creating backend directory...');
 execSync('mkdir backend');
}

// Install backend dependencies
console.log('📦 Installing backend dependencies...');
try {
 process.chdir('backend');

 if (!existsSync('package.json')) {
  console.log('📄 Creating package.json...');
  const packageJson = {
   "name": "drive-upload-service",
   "version": "1.0.0",
   "type": "module",
   "scripts": {
    "start": "node server.js",
    "dev": "node server.js"
   },
   "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "multer": "^1.4.5-lts.1",
    "googleapis": "^128.0.0",
    "dotenv": "^16.3.1"
   }
  };
  writeFileSync('package.json', JSON.stringify(packageJson, null, 2));
 }

 execSync('npm install', { stdio: 'inherit' });

 process.chdir('..');
} catch (error) {
 console.error('❌ Failed to install dependencies:', error.message);
 process.exit(1);
}

// Create environment file if it doesn't exist
if (!existsSync('backend/.env')) {
 console.log('⚙️ Creating environment template...');
 if (existsSync('backend/env.example')) {
  const envExample = readFileSync('backend/env.example', 'utf8');
  writeFileSync('backend/.env', envExample);
  console.log('📝 Created .env file from template');
 }
}

// Check frontend environment
console.log('\n🔧 Frontend Configuration:');
if (existsSync('.env')) {
 const envContent = readFileSync('.env', 'utf8');
 if (envContent.includes('VITE_USE_BACKEND=true')) {
  console.log('✅ Frontend configured for backend service');
 } else {
  console.log('⚠️  Frontend not configured for backend service');
  console.log('   Add to .env: VITE_USE_BACKEND=true');
 }
} else {
 console.log('⚠️  No .env file found in frontend');
 console.log('   Copy env.example to .env and configure');
}

console.log('\n✅ Backend setup complete!');
console.log('\n📋 Next Steps:');
console.log('1. Configure backend/.env with your Google Service Account credentials');
console.log('2. Start backend: cd backend && npm run dev');
console.log('3. Configure frontend .env with VITE_USE_BACKEND=true');
console.log('4. Test the setup by uploading an image');
console.log('\n📖 For detailed instructions, see PRODUCTION_DEPLOYMENT.md');

console.log('\n🎯 Quick Test Commands:');
console.log('Backend health: curl http://localhost:3001/api/health');
console.log('Backend auth: curl http://localhost:3001/api/test-auth');
console.log('Frontend dev: npm run dev');

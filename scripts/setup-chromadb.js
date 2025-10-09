#!/usr/bin/env node

/**
 * ChromaDB Setup Script
 * This script helps set up ChromaDB for the codebase indexing system
 */

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Setting up ChromaDB for Bugfree...\n');

// Check if ChromaDB is installed
function checkChromaDB() {
  return new Promise((resolve) => {
    const chroma = spawn('chroma', ['--version'], { stdio: 'pipe' });
    
    chroma.on('close', (code) => {
      if (code === 0) {
        console.log('✅ ChromaDB is already installed');
        resolve(true);
      } else {
        console.log('❌ ChromaDB is not installed');
        resolve(false);
      }
    });
    
    chroma.on('error', () => {
      console.log('❌ ChromaDB is not installed');
      resolve(false);
    });
  });
}

// Install ChromaDB
async function installChromaDB() {
  console.log('📦 Installing ChromaDB...');
  
  return new Promise((resolve, reject) => {
    const pip = spawn('pip', ['install', 'chromadb'], { stdio: 'inherit' });
    
    pip.on('close', (code) => {
      if (code === 0) {
        console.log('✅ ChromaDB installed successfully');
        resolve(true);
      } else {
        console.log('❌ Failed to install ChromaDB');
        reject(new Error('ChromaDB installation failed'));
      }
    });
  });
}

// Start ChromaDB server
function startChromaDB() {
  console.log('🔄 Starting ChromaDB server...');
  
  const chroma = spawn('chroma', ['run', '--host', 'localhost', '--port', '8000'], {
    stdio: 'pipe',
    detached: true
  });
  
  chroma.stdout.on('data', (data) => {
    console.log(`ChromaDB: ${data}`);
  });
  
  chroma.stderr.on('data', (data) => {
    console.error(`ChromaDB Error: ${data}`);
  });
  
  chroma.on('close', (code) => {
    console.log(`ChromaDB server exited with code ${code}`);
  });
  
  // Keep the process running
  chroma.unref();
  
  console.log('✅ ChromaDB server started on http://localhost:8000');
  console.log('📝 Note: Keep this terminal open to keep ChromaDB running');
  
  return chroma;
}

// Main setup function
async function setup() {
  try {
    const isInstalled = await checkChromaDB();
    
    if (!isInstalled) {
      await installChromaDB();
    }
    
    // Start ChromaDB server
    const server = startChromaDB();
    
    console.log('\n🎉 ChromaDB setup complete!');
    console.log('\n📋 Next steps:');
    console.log('1. Set your OPENAI_API_KEY environment variable');
    console.log('2. Run: npm run dev');
    console.log('3. The system will automatically use ChromaDB for semantic search');
    
    // Handle graceful shutdown
    process.on('SIGINT', () => {
      console.log('\n🛑 Shutting down ChromaDB server...');
      server.kill();
      process.exit(0);
    });
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
    console.log('\n🔧 Manual setup:');
    console.log('1. Install ChromaDB: pip install chromadb');
    console.log('2. Start server: chroma run --host localhost --port 8000');
    console.log('3. Set OPENAI_API_KEY environment variable');
    process.exit(1);
  }
}

setup();

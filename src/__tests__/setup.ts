// Test setup file
import { config } from 'dotenv';

// Load environment variables for testing
config({ path: '.env' });

// Set default test environment variables
process.env.EMBEDDING_PROVIDER = 'transformers';
process.env.EMBEDDING_DIMENSIONS = '384';
process.env.EMBEDDING_BATCH_SIZE = '10';
process.env.TRANSFORMERS_MODEL = 'Xenova/all-MiniLM-L6-v2';
process.env.CHROMA_HOST = 'localhost';
process.env.CHROMA_PORT = '8000';
process.env.CHROMA_PERSIST_DIRECTORY = './.chroma-test';

// Mock console methods to reduce noise in tests
const originalConsole = { ...console };
global.console = {
  ...console,
  // Keep error and warn for debugging
  log: originalConsole.log,
  info: originalConsole.info,
  debug: originalConsole.debug,
  error: originalConsole.error,
  warn: originalConsole.warn,
};
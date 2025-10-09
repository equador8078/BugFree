import OpenAI from 'openai';
import { pipeline } from '@xenova/transformers';
import { getEmbeddingConfig } from '../../config/embeddings';
import { createLogger } from '../../utils/logger';

// Global state
let openaiClient: OpenAI | null = null;
let transformersExtractor: any = null;
let embeddingConfig: ReturnType<typeof getEmbeddingConfig> | null = null;
const logger = createLogger('Embeddings');

// Initialize the appropriate embedding provider
async function initializeEmbeddingProvider(): Promise<void> {
  if (embeddingConfig) return; // Already initialized
  
  embeddingConfig = getEmbeddingConfig();
  
  if (embeddingConfig.provider === 'openai') {
    // Initialize OpenAI
    if (!openaiClient) {
      logger.info('🔑 Initializing OpenAI client', { model: embeddingConfig.model });
      openaiClient = new OpenAI({
        apiKey: embeddingConfig.apiKey
      });
      logger.info('✅ OpenAI client initialized successfully');
    }
  } else if (embeddingConfig.provider === 'transformers') {
    // Initialize Transformers.js
    if (!transformersExtractor) {
      logger.startOperation('Transformers.js model initialization', { 
        model: embeddingConfig.transformersModel || 'Xenova/all-MiniLM-L6-v2' 
      });
      try {
        transformersExtractor = await pipeline(
          'feature-extraction', 
          embeddingConfig.transformersModel || 'Xenova/all-MiniLM-L6-v2'
        );
        logger.completeOperation('Transformers.js model initialization');
      } catch (error) {
        logger.failOperation('Transformers.js model initialization', error);
        throw new Error('Failed to initialize Transformers.js embedding model');
      }
    }
  }
}

// Generate single embedding using the configured provider
export async function generateEmbedding(text: string): Promise<number[]> {
  await initializeEmbeddingProvider();
  
  if (embeddingConfig!.provider === 'openai') {
    return generateOpenAIEmbedding(text);
  } else {
    return generateTransformersEmbedding(text);
  }
}

// Generate multiple embeddings using the configured provider
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  await initializeEmbeddingProvider();
  
  if (embeddingConfig!.provider === 'openai') {
    return generateOpenAIEmbeddings(texts);
  } else {
    return generateTransformersEmbeddings(texts);
  }
}

// Generate embeddings in batches
export async function generateEmbeddingsBatch(texts: string[]): Promise<number[][]> {
  await initializeEmbeddingProvider();
  
  const results: number[][] = [];
  const batchSize = embeddingConfig!.batchSize;

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const batchEmbeddings = await generateEmbeddings(batch);
    results.push(...batchEmbeddings);
  }

  return results;
}

// OpenAI-specific embedding generation
async function generateOpenAIEmbedding(text: string): Promise<number[]> {
  if (!openaiClient) {
    throw new Error('OpenAI client not initialized');
  }
  
  try {
    logger.debug('Generating OpenAI embedding', { textLength: text.length });
    const response = await openaiClient.embeddings.create({
      model: embeddingConfig!.model,
      input: text,
      dimensions: embeddingConfig!.dimensions
    });

    logger.debug('OpenAI embedding generated successfully', { 
      dimensions: response.data[0].embedding.length 
    });
    return response.data[0].embedding;
  } catch (error) {
    logger.error('OpenAI embedding generation failed', error);
    throw error;
  }
}

async function generateOpenAIEmbeddings(texts: string[]): Promise<number[][]> {
  if (!openaiClient) {
    throw new Error('OpenAI client not initialized');
  }
  
  try {
    logger.debug('Generating OpenAI embeddings batch', { count: texts.length });
    const response = await openaiClient.embeddings.create({
      model: embeddingConfig!.model,
      input: texts,
      dimensions: embeddingConfig!.dimensions
    });

    logger.debug('OpenAI embeddings batch generated successfully', { 
      count: response.data.length 
    });
    return response.data.map(item => item.embedding);
  } catch (error) {
    logger.error('OpenAI embeddings batch generation failed', error);
    throw error;
  }
}

// Transformers.js-specific embedding generation
async function generateTransformersEmbedding(text: string): Promise<number[]> {
  if (!transformersExtractor) {
    throw new Error('Transformers.js extractor not initialized');
  }
  
  try {
    logger.debug('Generating Transformers.js embedding', { textLength: text.length });
    const output = await transformersExtractor(text, { 
      pooling: 'mean', 
      normalize: true 
    });
    
    logger.debug('Transformers.js embedding generated successfully', { 
      dimensions: output.data.length 
    });
    // Convert to regular array
    return Array.from(output.data);
  } catch (error) {
    logger.error('Transformers.js embedding generation failed', error);
    throw error;
  }
}

async function generateTransformersEmbeddings(texts: string[]): Promise<number[][]> {
  if (!transformersExtractor) {
    throw new Error('Transformers.js extractor not initialized');
  }
  
  try {
    logger.debug('Generating Transformers.js embeddings batch', { count: texts.length });
    const embeddings: number[][] = [];
    
    // Process texts one by one (Transformers.js handles batching internally)
    for (let i = 0; i < texts.length; i++) {
      const text = texts[i];
      logger.debug(`Processing text ${i + 1}/${texts.length}`, { textLength: text.length });
      
      const output = await transformersExtractor(text, { 
        pooling: 'mean', 
        normalize: true 
      });
      embeddings.push(Array.from(output.data));
    }
    
    logger.debug('Transformers.js embeddings batch generated successfully', { 
      count: embeddings.length 
    });
    return embeddings;
  } catch (error) {
    logger.error('Transformers.js embeddings batch generation failed', error);
    throw error;
  }
}

// Get embedding dimensions
export function getEmbeddingDimensions(): number {
  if (!embeddingConfig) {
    embeddingConfig = getEmbeddingConfig();
  }
  return embeddingConfig.dimensions;
}

// Get embedding model
export function getEmbeddingModel(): string {
  if (!embeddingConfig) {
    embeddingConfig = getEmbeddingConfig();
  }
  return embeddingConfig.model;
}

// Get current provider
export function getEmbeddingProvider(): string {
  if (!embeddingConfig) {
    embeddingConfig = getEmbeddingConfig();
  }
  return embeddingConfig.provider;
}

// Check if provider is available
export async function isProviderAvailable(): Promise<boolean> {
  try {
    await initializeEmbeddingProvider();
    return true;
  } catch (error) {
    return false;
  }
}
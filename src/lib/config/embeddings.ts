export interface EmbeddingConfig {
  provider: 'openai' | 'transformers' | 'auto';
  model: string;
  dimensions: number;
  batchSize: number;
  apiKey?: string;
  transformersModel?: string;
}

export interface ChromaConfig {
  collectionName: string;
  persistDirectory?: string;
  host?: string;
  port?: number;
}

export const embeddingConfig: EmbeddingConfig = {
  provider: (process.env.EMBEDDING_PROVIDER as 'openai' | 'transformers' | 'auto') || 'auto',
  model: process.env.EMBEDDING_MODEL || 'text-embedding-3-small',
  dimensions: parseInt(process.env.EMBEDDING_DIMENSIONS || '384'), // Transformers.js default
  batchSize: parseInt(process.env.EMBEDDING_BATCH_SIZE || '50'), // Smaller batch for local processing
  apiKey: process.env.OPENAI_API_KEY,
  transformersModel: process.env.TRANSFORMERS_MODEL || 'Xenova/all-MiniLM-L6-v2'
};

export const chromaConfig: ChromaConfig = {
  collectionName: 'codebase-embeddings',
  persistDirectory: process.env.CHROMA_PERSIST_DIRECTORY || './.chroma',
  host: process.env.CHROMA_HOST || 'localhost',
  port: parseInt(process.env.CHROMA_PORT || '8000')
};

export const getEmbeddingConfig = (): EmbeddingConfig => {
  // Auto-detect provider if not specified
  if (embeddingConfig.provider === 'auto') {
    if (embeddingConfig.apiKey) {
      embeddingConfig.provider = 'openai';
    } else {
      embeddingConfig.provider = 'transformers';
    }
  }
  
  // Validate OpenAI config if using OpenAI
  if (embeddingConfig.provider === 'openai' && !embeddingConfig.apiKey) {
    throw new Error('OPENAI_API_KEY environment variable is required when using OpenAI provider');
  }
  
  return embeddingConfig;
};

export const getChromaConfig = (): ChromaConfig => chromaConfig;
